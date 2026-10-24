import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { VIDEO_ERROR_MESSAGE } from "@/components/video-player";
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
	currentPlaybackVideoPlayer,
	playbackVideoPlayers,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";
import {
	BREATHE,
	modulePath,
	PDF,
	serveWellbeing,
	VIDEO,
} from "@/test-support/wellbeing-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const PLAY = "Reproduzir vídeo";
const VIDEO_NOT_FOUND_MESSAGE =
	"Não encontramos este vídeo. Ele pode ter sido removido.";
const VIDEO_OFFLINE_MESSAGE =
	"O vídeo precisa de conexão com a internet. Conecte-se para assistir.";

async function openVideo(mediaId = VIDEO.id, moduleId = BREATHE.id) {
	const router = renderRouter(APP_DIRECTORY, {
		initialUrl: `/wellbeing/${moduleId}/video/${mediaId}`,
	});
	await router;
	await screen.findByRole("header", { name: "Bem-Estar" });
	return { router };
}

async function openLoadedVideo() {
	const opened = await openVideo();
	await screen.findByRole("header", { name: BREATHE.title });
	return opened;
}

describe("wellbeing video screen", () => {
	let api: FakeApi;

	beforeEach(async () => {
		api = installFakeApi();
		serveWellbeing(api);
		resetVideoPlayers();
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
		await openVideo();

		expect(
			await screen.findByRole("progressbar", { name: "Carregando vídeo" }),
		).toBeOnTheScreen();
		expect(playbackVideoPlayers()).toHaveLength(0);

		await act(async () => moduleGate.resolve({ status: 200, body: BREATHE }));

		expect(await screen.findByRole("button", { name: PLAY })).toBeOnTheScreen();
	});

	it("shows the summary of the module as the subtitle, besides the instruction", async () => {
		await openLoadedVideo();

		expect(screen.getByText(BREATHE.summary)).toBeOnTheScreen();
		expect(screen.getByText(VIDEO.caption)).toBeOnTheScreen();
	});

	it("draws no subtitle when the module has no summary", async () => {
		serveWellbeing(api, { modules: [{ ...BREATHE, summary: "" }] });
		await openLoadedVideo();

		expect(screen.queryByText(BREATHE.summary)).toBeNull();
		expect(screen.getByText(VIDEO.caption)).toBeOnTheScreen();
	});

	it("shows the player with the video of the API, then the title and the instruction", async () => {
		await openLoadedVideo();

		expect(currentPlaybackVideoPlayer().source).toBe(VIDEO.file);
		expect(screen.getByRole("button", { name: PLAY })).toBeOnTheScreen();
		expect(
			screen.getByRole("progressbar", { name: "Progresso do vídeo" }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: "Desativar som" }),
		).toBeOnTheScreen();
		expect(screen.getByText(VIDEO.caption)).toBeOnTheScreen();
	});

	it("plays the video inside the app", async () => {
		await openLoadedVideo();

		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		expect(currentPlaybackVideoPlayer().play).toHaveBeenCalledTimes(1);
		expect(
			screen.getByRole("button", { name: "Pausar vídeo" }),
		).toBeOnTheScreen();
	});

	it("draws no instruction line when the video has no caption", async () => {
		const withoutCaption = {
			...BREATHE,
			media: [{ ...VIDEO, caption: "" }],
		};
		serveWellbeing(api, { modules: [withoutCaption] });
		await openLoadedVideo();

		expect(screen.queryByText(VIDEO.caption)).toBeNull();
		expect(screen.getByRole("button", { name: PLAY })).toBeOnTheScreen();
	});

	it("shows a clear error, with retry, when the video file does not load", async () => {
		await openLoadedVideo();

		await act(async () =>
			currentPlaybackVideoPlayer().emit("statusChange", { status: "error" }),
		);

		expect(screen.getByRole("alert")).toHaveTextContent(VIDEO_ERROR_MESSAGE);
		expect(
			screen.getByRole("button", { name: "Tentar novamente" }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("header", { name: BREATHE.title }),
		).toBeOnTheScreen();
	});

	it("keeps the Bem-Estar tab selected", async () => {
		await openLoadedVideo();

		expect(
			screen
				.getAllByRole("tab", { selected: true })
				.map((tab) => tab.props.accessibilityLabel),
		).toEqual(["Bem-Estar"]);
	});

	it("goes back to the Bem-Estar list when opened directly by a link", async () => {
		const { router } = await openLoadedVideo();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/wellbeing");
	});

	describe("media that is not there", () => {
		it("says the video was not found when the module does not have it", async () => {
			await openVideo("unknown-media");

			expect(
				await screen.findByText(VIDEO_NOT_FOUND_MESSAGE),
			).toBeOnTheScreen();
			expect(playbackVideoPlayers()).toHaveLength(0);
		});

		it("does not play a PDF as a video", async () => {
			await openVideo(PDF.id);

			expect(
				await screen.findByText(VIDEO_NOT_FOUND_MESSAGE),
			).toBeOnTheScreen();
			expect(playbackVideoPlayers()).toHaveLength(0);
		});
	});

	describe("error", () => {
		it("shows the backend message when the module cannot be loaded", async () => {
			serveWellbeing(api, { modules: [] });
			api.on("GET", modulePath(BREATHE.id), () =>
				errorResponse(404, "NOT_FOUND", "Conteúdo não encontrado."),
			);
			await openVideo();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Conteúdo não encontrado.",
			);
			expect(playbackVideoPlayers()).toHaveLength(0);
		});
	});

	describe("offline", () => {
		it("says there is no connection when the module was never loaded", async () => {
			onlineManager.setOnline(false);
			await openVideo();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
		});

		it("warns that the video needs a connection instead of failing silently", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModule(BREATHE.id), BREATHE);
			onlineManager.setOnline(false);
			await openLoadedVideo();

			expect(screen.getByText(VIDEO_OFFLINE_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: PLAY })).toBeNull();
			expect(playbackVideoPlayers()).toHaveLength(0);
			expect(screen.getByText(VIDEO.caption)).toBeOnTheScreen();
		});

		it("brings the player back when the connection returns", async () => {
			queryClient.setQueryData(queryKeys.wellbeingModule(BREATHE.id), BREATHE);
			onlineManager.setOnline(false);
			await openLoadedVideo();

			await act(async () => onlineManager.setOnline(true));

			expect(
				await screen.findByRole("button", { name: PLAY }),
			).toBeOnTheScreen();
			expect(screen.queryByText(VIDEO_OFFLINE_MESSAGE)).toBeNull();
		});
	});
});
