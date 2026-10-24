import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import { openBrowserAsync, type WebBrowserResult } from "expo-web-browser";

import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	BREATHE,
	modulePath,
	PDF,
	serveWellbeing,
	VIDEO,
} from "@/test-support/wellbeing-fixtures";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const OPEN_PDF = "Abrir PDF";
const PDF_NOT_FOUND_MESSAGE =
	"Não encontramos este material. Ele pode ter sido removido.";
const PDF_OFFLINE_MESSAGE =
	"Abrir o PDF exige conexão com a internet. Conecte-se e tente novamente.";
const PDF_OPEN_ERROR_MESSAGE =
	"Não foi possível abrir o PDF. Tente novamente em instantes.";
const BROWSER_OPENED = { type: "opened" } as WebBrowserResult;

async function openPdf(mediaId = PDF.id) {
	const router = renderRouter(APP_DIRECTORY, {
		initialUrl: `/wellbeing/${BREATHE.id}/pdf/${mediaId}`,
	});
	await router;
	await screen.findByRole("header", { name: "Bem-Estar" });
	return { router };
}

async function openLoadedPdf() {
	const opened = await openPdf();
	await screen.findByRole("button", { name: OPEN_PDF });
	return opened;
}

function openButton() {
	return screen.getByRole("button", { name: OPEN_PDF });
}

describe("wellbeing PDF screen", () => {
	let api: FakeApi;
	const openBrowser = jest.mocked(openBrowserAsync);

	beforeEach(async () => {
		api = installFakeApi();
		serveWellbeing(api);
		openBrowser.mockReset();
		openBrowser.mockResolvedValue(BROWSER_OPENED);
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	it("announces the loading until the module arrives", async () => {
		const moduleGate = deferred<FakeApiResponse>();
		// A lista, montada por baixo na pilha, não traz o módulo: a tela depende da própria busca.
		serveWellbeing(api, { modules: [] });
		api.on("GET", modulePath(BREATHE.id), () => moduleGate.promise);
		await openPdf();

		expect(
			await screen.findByRole("progressbar", { name: "Carregando material" }),
		).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: OPEN_PDF })).toBeNull();

		await act(async () => moduleGate.resolve({ status: 200, body: BREATHE }));

		expect(
			await screen.findByRole("button", { name: OPEN_PDF }),
		).toBeOnTheScreen();
	});

	it("shows the file card of the design: name, pages, size and the thumbnail pagination", async () => {
		await openLoadedPdf();

		expect(screen.getByText(PDF.caption)).toBeOnTheScreen();
		expect(screen.getByText("PDF – 8 páginas • 2,4 MB")).toBeOnTheScreen();
		expect(screen.getByText("1/8")).toBeOnTheScreen();
	});

	it("leaves out the pages and the thumbnail pagination when the backend does not know them", async () => {
		serveWellbeing(api, {
			modules: [{ ...BREATHE, media: [{ ...PDF, page_count: null }] }],
		});
		await openLoadedPdf();

		expect(screen.getByText("PDF – 2,4 MB")).toBeOnTheScreen();
		expect(screen.queryByText("1/8")).toBeNull();
	});

	it("leaves out the size when the backend does not know it", async () => {
		serveWellbeing(api, {
			modules: [{ ...BREATHE, media: [{ ...PDF, size_bytes: null }] }],
		});
		await openLoadedPdf();

		expect(screen.getByText("PDF – 8 páginas")).toBeOnTheScreen();
		expect(screen.getByText("1/8")).toBeOnTheScreen();
	});

	it("shows only the file kind when neither the pages nor the size are known", async () => {
		serveWellbeing(api, {
			modules: [
				{ ...BREATHE, media: [{ ...PDF, page_count: null, size_bytes: null }] },
			],
		});
		await openLoadedPdf();

		expect(screen.getByText("PDF")).toBeOnTheScreen();
		expect(screen.queryByText(/páginas|MB/)).toBeNull();
	});

	it("names the material after the module when the PDF has no caption", async () => {
		serveWellbeing(api, {
			modules: [{ ...BREATHE, media: [{ ...PDF, caption: "" }] }],
		});
		await openLoadedPdf();

		expect(screen.getByText(BREATHE.title)).toBeOnTheScreen();
	});

	it("opens the file URL of the API, untouched, in the system browser", async () => {
		await openLoadedPdf();

		await fireEvent.press(openButton());

		expect(openBrowser).toHaveBeenCalledTimes(1);
		expect(openBrowser).toHaveBeenCalledWith(PDF.file);
		await waitFor(() => expect(openButton()).toBeEnabled());
		expect(screen.queryByRole("alert")).toBeNull();
	});

	it("blocks the button and shows progress while the file is opening", async () => {
		const browserGate = deferred<WebBrowserResult>();
		openBrowser.mockReturnValue(browserGate.promise);
		await openLoadedPdf();

		await fireEvent.press(openButton());

		await waitFor(() => expect(openButton()).toBeDisabled());
		expect(openButton().props.accessibilityState).toMatchObject({ busy: true });

		await act(async () => browserGate.resolve(BROWSER_OPENED));

		await waitFor(() => expect(openButton()).toBeEnabled());
	});

	it("says the file could not be opened when the browser fails, and lets the person try again", async () => {
		openBrowser.mockRejectedValueOnce(new Error("no browser activity"));
		await openLoadedPdf();

		await fireEvent.press(openButton());

		expect(await screen.findByRole("alert")).toHaveTextContent(
			PDF_OPEN_ERROR_MESSAGE,
		);
		expect(screen.queryByText(/no browser activity/)).toBeNull();
		await waitFor(() => expect(openButton()).toBeEnabled());

		await fireEvent.press(openButton());

		await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
		expect(openBrowser).toHaveBeenCalledTimes(2);
	});

	it("keeps the Bem-Estar tab selected", async () => {
		await openLoadedPdf();

		expect(
			screen
				.getAllByRole("tab", { selected: true })
				.map((tab) => tab.props.accessibilityLabel),
		).toEqual(["Bem-Estar"]);
	});

	it("goes back to the Bem-Estar list when opened directly by a link", async () => {
		const { router } = await openLoadedPdf();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/wellbeing");
	});

	describe("media that is not there", () => {
		it("says the material was not found when the module does not have it", async () => {
			await openPdf("unknown-media");

			expect(await screen.findByText(PDF_NOT_FOUND_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: OPEN_PDF })).toBeNull();
		});

		it("does not offer a video as a PDF", async () => {
			await openPdf(VIDEO.id);

			expect(await screen.findByText(PDF_NOT_FOUND_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("error", () => {
		it("shows the backend message when the module cannot be loaded", async () => {
			serveWellbeing(api, { modules: [] });
			api.on("GET", modulePath(BREATHE.id), () =>
				errorResponse(404, "NOT_FOUND", "Conteúdo não encontrado."),
			);
			await openPdf();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Conteúdo não encontrado.",
			);
			expect(screen.queryByRole("button", { name: OPEN_PDF })).toBeNull();
		});
	});

	describe("offline", () => {
		it("says there is no connection when the module was never loaded", async () => {
			onlineManager.setOnline(false);
			await openPdf();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
		});

		it("shows the cached card, and warns instead of opening the browser", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModule(BREATHE.id), BREATHE);
			onlineManager.setOnline(false);
			await openLoadedPdf();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(PDF.caption)).toBeOnTheScreen();

			await fireEvent.press(openButton());

			expect(screen.getByText(PDF_OFFLINE_MESSAGE)).toBeOnTheScreen();
			expect(openBrowser).not.toHaveBeenCalled();
			expect(openButton()).toBeEnabled();
		});

		it("opens the file, and drops the warning, once the connection is back", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModule(BREATHE.id), BREATHE);
			onlineManager.setOnline(false);
			await openLoadedPdf();
			await fireEvent.press(openButton());
			await act(async () => onlineManager.setOnline(true));

			await fireEvent.press(openButton());

			expect(openBrowser).toHaveBeenCalledWith(PDF.file);
			await waitFor(() =>
				expect(screen.queryByText(PDF_OFFLINE_MESSAGE)).toBeNull(),
			);
		});
	});
});
