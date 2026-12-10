import { router } from "expo-router";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { Text } from "react-native";

import {
	currentVideoPlayer,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";

import {
	CENTER_PLAY_TEST_ID,
	VIDEO_ERROR_MESSAGE,
	VideoPlayer,
} from "./video-player";

const VIDEO_URL = "http://192.168.0.10:8000/media/wellbeing/respire.mp4";
const PLAY = "Reproduzir vídeo";
const PAUSE = "Pausar vídeo";
const MUTE = "Desativar som";
const UNMUTE = "Ativar som";

function PlayerScreen() {
	return <VideoPlayer sourceUrl={VIDEO_URL} />;
}

function OtherScreen() {
	return <Text>Outra tela</Text>;
}

// O player pausa ao perder o foco da navegação: por isso o teste o monta dentro de uma rota.
// A segunda rota usa um caminho que existe no app, o único tipo que o roteador tipado aceita.
async function renderPlayer() {
	await renderRouter({ index: PlayerScreen, profile: OtherScreen });
	return currentVideoPlayer();
}

function centerPlayButton() {
	return screen.queryByTestId(CENTER_PLAY_TEST_ID, {
		includeHiddenElements: true,
	});
}

function progress() {
	return screen.getByRole("progressbar", { name: "Progresso do vídeo" });
}

describe("VideoPlayer", () => {
	beforeEach(() => {
		resetVideoPlayers();
	});

	afterEach(async () => {
		await cleanup();
	});

	it("loads the video from the URL the API returned, untouched", async () => {
		const player = await renderPlayer();

		expect(player.source).toBe(VIDEO_URL);
		expect(screen.getByTestId("video-view")).toBeOnTheScreen();
	});

	it("asks the player to report the time, so the progress bar can move", async () => {
		const player = await renderPlayer();

		expect(player.timeUpdateEventInterval).toBeGreaterThan(0);
	});

	it("starts paused, with play, progress and sound controls labeled in Portuguese", async () => {
		const player = await renderPlayer();

		expect(screen.getByRole("button", { name: PLAY })).toBeOnTheScreen();
		expect(screen.getByRole("button", { name: MUTE })).toBeOnTheScreen();
		expect(progress()).toHaveProp("accessibilityValue", {
			min: 0,
			max: 100,
			now: 0,
		});
		expect(player.play).not.toHaveBeenCalled();
	});

	it("plays when the play control is pressed, and turns it into pause", async () => {
		const player = await renderPlayer();

		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		expect(player.play).toHaveBeenCalledTimes(1);
		expect(screen.getByRole("button", { name: PAUSE })).toBeOnTheScreen();
		expect(screen.queryByRole("button", { name: PLAY })).toBeNull();
	});

	it("pauses when the pause control is pressed", async () => {
		const player = await renderPlayer();
		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		await fireEvent.press(screen.getByRole("button", { name: PAUSE }));

		expect(player.pause).toHaveBeenCalledTimes(1);
		expect(screen.getByRole("button", { name: PLAY })).toBeOnTheScreen();
	});

	it("plays from the big center button, which leaves while the video plays", async () => {
		const player = await renderPlayer();
		const centerButton = centerPlayButton();
		expect(centerButton).not.toBeNull();

		await fireEvent.press(centerButton as NonNullable<typeof centerButton>);

		expect(player.play).toHaveBeenCalledTimes(1);
		expect(centerPlayButton()).toBeNull();
	});

	it("keeps the center button out of the screen reader, which already has the play control", async () => {
		await renderPlayer();

		expect(screen.getAllByRole("button", { name: PLAY })).toHaveLength(1);
		expect(centerPlayButton()).toHaveProp("accessible", false);
	});

	it("turns the sound off and on, and says which one the control does", async () => {
		const player = await renderPlayer();

		await fireEvent.press(screen.getByRole("button", { name: MUTE }));
		expect(player.muted).toBe(true);
		expect(screen.getByRole("button", { name: UNMUTE })).toBeOnTheScreen();

		await fireEvent.press(screen.getByRole("button", { name: UNMUTE }));
		expect(player.muted).toBe(false);
		expect(screen.getByRole("button", { name: MUTE })).toBeOnTheScreen();
	});

	it("moves the progress bar with the time the player reports", async () => {
		const player = await renderPlayer();

		await act(async () => {
			player.emit("sourceLoad", { duration: 300 });
			player.emit("timeUpdate", { currentTime: 75 });
		});

		expect(progress()).toHaveProp("accessibilityValue", {
			min: 0,
			max: 100,
			now: 25,
		});
	});

	it("keeps the progress between 0 and 100 when the player reports odd times", async () => {
		const player = await renderPlayer();

		await act(async () => {
			player.emit("sourceLoad", { duration: 300 });
			player.emit("timeUpdate", { currentTime: 301 });
		});
		expect(progress().props.accessibilityValue.now).toBe(100);

		await act(async () => player.emit("timeUpdate", { currentTime: -1 }));
		expect(progress().props.accessibilityValue.now).toBe(0);
	});

	it("shows no progress while the duration is unknown", async () => {
		const player = await renderPlayer();

		await act(async () => player.emit("timeUpdate", { currentTime: 30 }));

		expect(progress().props.accessibilityValue.now).toBe(0);
	});

	it("shows that the video is loading, in place of the center button", async () => {
		const player = await renderPlayer();

		await act(async () => player.emit("statusChange", { status: "loading" }));

		expect(screen.getByLabelText("Carregando vídeo")).toBeOnTheScreen();
		expect(centerPlayButton()).toBeNull();
	});

	it("starts over when play is pressed after the video ended", async () => {
		const player = await renderPlayer();
		await fireEvent.press(screen.getByRole("button", { name: PLAY }));
		await act(async () => {
			player.emit("playToEnd");
			player.emit("playingChange", { isPlaying: false });
		});

		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		expect(player.replay).toHaveBeenCalledTimes(1);
		expect(player.play).toHaveBeenCalledTimes(1);
	});

	it("goes back to plain play after the video was started over", async () => {
		const player = await renderPlayer();
		await act(async () => player.emit("playToEnd"));
		await fireEvent.press(screen.getByRole("button", { name: PLAY }));
		await fireEvent.press(screen.getByRole("button", { name: PAUSE }));

		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		expect(player.replay).toHaveBeenCalledTimes(1);
		expect(player.play).toHaveBeenCalledTimes(1);
	});

	describe("when the video does not load", () => {
		async function renderFailedPlayer() {
			const player = await renderPlayer();
			await act(async () =>
				player.emit("statusChange", {
					status: "error",
					error: { message: "HTTP 404" },
				}),
			);
			return player;
		}

		it("shows a clear message in Portuguese, without the technical error", async () => {
			await renderFailedPlayer();

			expect(screen.getByRole("alert")).toHaveTextContent(VIDEO_ERROR_MESSAGE);
			expect(screen.queryByText(/404/)).toBeNull();
			expect(screen.queryByTestId("video-view")).toBeNull();
			expect(screen.queryByRole("button", { name: PLAY })).toBeNull();
		});

		it("loads the same URL again when the retry is pressed", async () => {
			const player = await renderFailedPlayer();

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			expect(player.replaceAsync).toHaveBeenCalledWith(VIDEO_URL);
			expect(screen.getByTestId("video-view")).toBeOnTheScreen();
			expect(screen.getByLabelText("Carregando vídeo")).toBeOnTheScreen();
		});

		it("shows the error again when the retry cannot even start", async () => {
			const player = await renderFailedPlayer();
			player.replaceAsync.mockRejectedValueOnce(new Error("no source"));

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				VIDEO_ERROR_MESSAGE,
			);
		});
	});

	it("pauses when the person leaves the screen", async () => {
		const player = await renderPlayer();
		await fireEvent.press(screen.getByRole("button", { name: PLAY }));

		await act(async () => router.push("/profile"));

		expect(screen.getByText("Outra tela")).toBeOnTheScreen();
		expect(player.pause).toHaveBeenCalled();
	});

	it("stops listening to the player once the screen is gone", async () => {
		const player = await renderPlayer();
		expect(player.listenerCount("statusChange")).toBe(1);

		await cleanup();

		expect(player.listenerCount("statusChange")).toBe(0);
		expect(player.listenerCount("timeUpdate")).toBe(0);
	});
});
