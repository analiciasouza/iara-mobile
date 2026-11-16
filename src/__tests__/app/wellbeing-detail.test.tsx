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
	loadVideoDuration,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";
import {
	BODY_AND_MIND,
	BREATHE,
	COVER_IMAGE,
	EXTRA_IMAGE,
	INACTIVE_CATEGORY,
	LINK_TITLE,
	LINK_URL,
	MENTAL_HEALTH,
	MINDFUL_BREAK,
	MODULE_COVER_URL,
	modulePath,
	PDF,
	pagePath,
	SLEEP_WELL,
	serveWellbeing,
	VIDEO,
} from "@/test-support/wellbeing-fixtures";

jest.mock("expo-web-browser", () => ({ openBrowserAsync: jest.fn() }));

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const IMAGE_TEST_ID = "expo-image";
const VIDEO_ROW = `Vídeo – 5 min: ${VIDEO.caption}`;
const VIDEO_ROW_WITHOUT_DURATION = `Vídeo: ${VIDEO.caption}`;
const FIVE_MINUTES = 300;
const PDF_ROW = `Material de apoio – PDF: ${PDF.caption}`;
const NOT_FOUND_MESSAGE = "Este conteúdo não está mais disponível.";
const LINK_HINT = "Abre no navegador";
const LINK_DOMAIN = "youtube.com";
const LINK_OFFLINE_MESSAGE =
	"Abrir o link exige conexão com a internet. Conecte-se e tente novamente.";
const LINK_OPEN_ERROR_MESSAGE =
	"Não foi possível abrir o link. Tente novamente em instantes.";
const BROWSER_OPENED = { type: "opened" } as WebBrowserResult;
const WITH_LINK_ONLY = {
	...SLEEP_WELL,
	link_url: LINK_URL,
	link_title: LINK_TITLE,
};

async function openModule(moduleId: string) {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: `/wellbeing/${moduleId}`,
	});
	await screen.findByRole("header", { name: "Bem-Estar" });
	return { router };
}

async function openLoadedModule(module = BREATHE) {
	const opened = await openModule(module.id);
	await screen.findByRole("header", { name: module.title });
	return opened;
}

function images() {
	// Sem os elementos ocultos: a lista de Bem-Estar fica montada por baixo, na pilha da aba.
	return screen.queryAllByTestId(IMAGE_TEST_ID);
}

describe("wellbeing detail screen", () => {
	let api: FakeApi;
	const openBrowser = jest.mocked(openBrowserAsync);

	function detailRequests(moduleId = BREATHE.id) {
		return api.requestsTo("GET", modulePath(moduleId));
	}

	beforeEach(async () => {
		api = installFakeApi();
		serveWellbeing(api);
		resetVideoPlayers();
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

	describe("loading", () => {
		it("announces the loading until the module arrives, then shows it", async () => {
			const moduleGate = deferred<FakeApiResponse>();
			serveWellbeing(api, { modules: [] });
			api.on("GET", modulePath(BREATHE.id), () => moduleGate.promise);
			await openModule(BREATHE.id);

			expect(
				await screen.findByRole("progressbar", { name: "Carregando conteúdo" }),
			).toBeOnTheScreen();

			await act(async () => moduleGate.resolve({ status: 200, body: BREATHE }));

			expect(
				await screen.findByRole("header", { name: "Respire" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("shows the cover, the title, the category and the text", async () => {
			await openLoadedModule();

			expect(
				screen.getByRole("image", { name: COVER_IMAGE.caption }),
			).toHaveProp("source", COVER_IMAGE.file);
			expect(await screen.findByText(MENTAL_HEALTH.name)).toBeOnTheScreen();
			expect(screen.getByText(BREATHE.body)).toBeOnTheScreen();
		});

		it("uses the media URLs exactly as the API returned them", async () => {
			await openLoadedModule();

			expect(images().map((image) => image.props.source)).toEqual([
				COVER_IMAGE.file,
				EXTRA_IMAGE.file,
			]);
		});

		it("shows the video row without the duration until the video loads", async () => {
			await openLoadedModule();

			expect(
				screen.getByRole("link", { name: VIDEO_ROW_WITHOUT_DURATION }),
			).toBeOnTheScreen();
			expect(screen.getByText("Vídeo")).toBeOnTheScreen();
		});

		it("lists the video, the PDF and the other images, without repeating the cover", async () => {
			await openLoadedModule();
			await act(async () => loadVideoDuration(VIDEO.file, FIVE_MINUTES));

			expect(screen.getByRole("link", { name: VIDEO_ROW })).toBeOnTheScreen();
			expect(screen.getByRole("link", { name: PDF_ROW })).toBeOnTheScreen();
			expect(screen.getByText("Vídeo – 5 min")).toBeOnTheScreen();
			expect(screen.getByText("Material de apoio – PDF")).toBeOnTheScreen();
			expect(
				screen.getByRole("image", { name: EXTRA_IMAGE.caption }),
			).toBeOnTheScreen();
			expect(images()).toHaveLength(2);
		});

		it("reads the text as basic markdown", async () => {
			const withMarkdown = {
				...SLEEP_WELL,
				body: "## Antes de dormir\n\nDesligue as **telas**.\n\n- Luz baixa\n- Silêncio",
			};
			serveWellbeing(api, { modules: [withMarkdown] });
			await openLoadedModule(withMarkdown);

			expect(
				screen.getByRole("header", { name: "Antes de dormir" }),
			).toBeOnTheScreen();
			expect(screen.getByText("Desligue as telas.")).toBeOnTheScreen();
			expect(screen.getByText("Luz baixa")).toBeOnTheScreen();
			expect(screen.queryByText(/\*\*|##/)).toBeNull();
		});

		it("shows a placeholder instead of the cover, and no media block, for a module without media", async () => {
			await openLoadedModule(SLEEP_WELL);

			expect(images()).toHaveLength(0);
			expect(screen.queryByRole("link")).toBeNull();
			expect(screen.getByText(SLEEP_WELL.body)).toBeOnTheScreen();
		});

		it("says the image is unavailable when the cover does not load", async () => {
			await openLoadedModule(BODY_AND_MIND);

			await fireEvent(images()[0], "error", { error: "404" });

			expect(
				screen.getByRole("image", { name: "Imagem indisponível" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: BODY_AND_MIND.title }),
			).toBeOnTheScreen();
		});

		it("leaves the category tag out when the category is inactive", async () => {
			const archived = { ...SLEEP_WELL, category: INACTIVE_CATEGORY.id };
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, INACTIVE_CATEGORY],
				modules: [archived],
			});
			await openLoadedModule(archived);
			await screen.findByText(archived.body);

			expect(screen.queryByText(INACTIVE_CATEGORY.name)).toBeNull();
		});

		it("still opens the content when the categories cannot be loaded", async () => {
			api.on("GET", pagePath("categories"), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);
			await openLoadedModule();

			expect(screen.getByText(BREATHE.body)).toBeOnTheScreen();
			expect(screen.queryByText(MENTAL_HEALTH.name)).toBeNull();
			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	describe("cover from the cover field", () => {
		beforeEach(() => {
			serveWellbeing(api, { modules: [MINDFUL_BREAK] });
		});

		it("shows the module cover, and lists every image as an attachment", async () => {
			await openLoadedModule(MINDFUL_BREAK);

			expect(images().map((image) => image.props.source)).toEqual([
				MODULE_COVER_URL,
				EXTRA_IMAGE.file,
			]);
			expect(
				screen.getByRole("image", { name: EXTRA_IMAGE.caption }),
			).toBeOnTheScreen();
			expect(screen.getByText(EXTRA_IMAGE.caption)).toBeOnTheScreen();
		});
	});

	describe("link", () => {
		function linkRow() {
			return screen.getByRole("link", { name: LINK_TITLE });
		}

		it("shows the link after the attachments, with its domain and the browser hint", async () => {
			serveWellbeing(api, { modules: [MINDFUL_BREAK] });
			await openLoadedModule(MINDFUL_BREAK);

			expect(
				screen.getAllByRole("link").map((row) => row.props.accessibilityLabel),
			).toEqual([PDF_ROW, LINK_TITLE]);
			expect(linkRow()).toHaveProp("accessibilityHint", LINK_HINT);
			expect(screen.getByText(LINK_DOMAIN)).toBeOnTheScreen();
		});

		it("shows the link after the text when the module has no attachments", async () => {
			serveWellbeing(api, { modules: [WITH_LINK_ONLY] });
			await openLoadedModule(WITH_LINK_ONLY);

			expect(screen.getAllByRole("link")).toHaveLength(1);
			expect(linkRow()).toBeOnTheScreen();
		});

		it("shows no link when the module has none", async () => {
			await openLoadedModule();

			expect(screen.queryByRole("link", { name: LINK_TITLE })).toBeNull();
			expect(screen.queryByText(LINK_DOMAIN)).toBeNull();
		});

		it("opens the URL in the browser when pressed", async () => {
			serveWellbeing(api, { modules: [WITH_LINK_ONLY] });
			await openLoadedModule(WITH_LINK_ONLY);

			await fireEvent.press(linkRow());

			expect(openBrowser).toHaveBeenCalledWith(LINK_URL);
			expect(screen.queryByText(LINK_OPEN_ERROR_MESSAGE)).toBeNull();
		});

		it("says the link could not be opened, without technical detail, and lets it be tried again", async () => {
			openBrowser.mockRejectedValueOnce(new Error("No browser activity found"));
			serveWellbeing(api, { modules: [WITH_LINK_ONLY] });
			await openLoadedModule(WITH_LINK_ONLY);

			await fireEvent.press(linkRow());

			expect(await screen.findByRole("alert")).toHaveTextContent(
				LINK_OPEN_ERROR_MESSAGE,
			);
			expect(screen.queryByText(/No browser activity/)).toBeNull();

			await fireEvent.press(linkRow());

			await waitFor(() =>
				expect(screen.queryByText(LINK_OPEN_ERROR_MESSAGE)).toBeNull(),
			);
			expect(openBrowser).toHaveBeenCalledTimes(2);
		});

		it("warns instead of opening the browser without connection", async () => {
			queryClient.setQueryData(
				queryKeys.wellbeingModule(WITH_LINK_ONLY.id),
				WITH_LINK_ONLY,
			);
			onlineManager.setOnline(false);
			await openLoadedModule(WITH_LINK_ONLY);

			await fireEvent.press(linkRow());

			expect(screen.getByText(LINK_OFFLINE_MESSAGE)).toBeOnTheScreen();
			expect(openBrowser).not.toHaveBeenCalled();
		});
	});

	describe("error", () => {
		it("shows the backend message when the module does not exist", async () => {
			api.on("GET", modulePath("missing"), () =>
				errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE),
			);
			await openModule("missing");

			expect(await screen.findByRole("alert")).toHaveTextContent(
				NOT_FOUND_MESSAGE,
			);
			expect(
				screen.getByRole("button", { name: "Tentar novamente" }),
			).toBeOnTheScreen();
		});

		it("loads the module when the retry works", async () => {
			// A lista, montada por baixo na pilha, não traz o módulo: sem isso o detalhe abriria
			// com o dado dela, sem depender da própria requisição.
			serveWellbeing(api, { modules: [] });
			api.on("GET", modulePath(BREATHE.id), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);
			await openModule(BREATHE.id);
			await screen.findByRole("alert");
			api.on("GET", modulePath(BREATHE.id), () => ({
				status: 200,
				body: BREATHE,
			}));

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			expect(
				await screen.findByRole("header", { name: "Respire" }),
			).toBeOnTheScreen();
		});
	});

	describe("offline", () => {
		it("says there is no connection when the module was never loaded", async () => {
			onlineManager.setOnline(false);
			await openModule(BREATHE.id);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(detailRequests()).toHaveLength(0);
		});

		it("opens a module seen only in the list, from the cache, with the outdated notice", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [
				BREATHE,
				BODY_AND_MIND,
			]);
			onlineManager.setOnline(false);
			await openLoadedModule(BODY_AND_MIND);

			expect(screen.getByText(BODY_AND_MIND.body)).toBeOnTheScreen();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(detailRequests(BODY_AND_MIND.id)).toHaveLength(0);
		});

		it("opens a module already opened before, from its own cache", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModule(BREATHE.id), BREATHE);
			onlineManager.setOnline(false);
			await openLoadedModule();

			expect(screen.getByText(BREATHE.body)).toBeOnTheScreen();
			// Sem rede o vídeo não carrega: a linha fica sem a duração, e continua abrindo o vídeo.
			expect(
				screen.getByRole("link", { name: VIDEO_ROW_WITHOUT_DURATION }),
			).toBeOnTheScreen();
		});
	});

	describe("navigation", () => {
		function selectedTabs() {
			return screen
				.getAllByRole("tab", { selected: true })
				.map((tab) => tab.props.accessibilityLabel);
		}

		it("keeps the Bem-Estar tab selected", async () => {
			await openLoadedModule();

			expect(selectedTabs()).toEqual(["Bem-Estar"]);
		});

		it("opens the video screen from the video row", async () => {
			const { router } = await openLoadedModule();

			await fireEvent.press(
				screen.getByRole("link", { name: VIDEO_ROW_WITHOUT_DURATION }),
			);

			expect(router.getPathname()).toBe(
				`/wellbeing/${BREATHE.id}/video/${VIDEO.id}`,
			);
			expect(selectedTabs()).toEqual(["Bem-Estar"]);
		});

		it("opens the PDF screen from the PDF row", async () => {
			const { router } = await openLoadedModule();

			await fireEvent.press(screen.getByRole("link", { name: PDF_ROW }));

			expect(router.getPathname()).toBe(
				`/wellbeing/${BREATHE.id}/pdf/${PDF.id}`,
			);
			expect(selectedTabs()).toEqual(["Bem-Estar"]);
		});

		it("goes back to the Bem-Estar list, even when opened directly by a link", async () => {
			const { router } = await openLoadedModule();

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/wellbeing");
			expect(
				await screen.findByText("Cuidar de você também é parte do ensino."),
			).toBeOnTheScreen();
		});
	});
});
