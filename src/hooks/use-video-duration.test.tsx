import { act, renderHook } from "@testing-library/react-native";

import {
	createdVideoPlayers,
	currentVideoPlayer,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";

import { useVideoDuration } from "./use-video-duration";

const VIDEO_URL = "http://192.168.0.10:8000/media/wellbeing/respire.mp4";
const FIVE_MINUTES = 300;

describe("useVideoDuration", () => {
	beforeEach(() => {
		resetVideoPlayers();
	});

	it("loads the video in a muted player that never plays", async () => {
		await renderHook(() => useVideoDuration(VIDEO_URL));

		const player = currentVideoPlayer();
		expect(createdVideoPlayers()).toHaveLength(1);
		expect(player.source).toBe(VIDEO_URL);
		expect(player.muted).toBe(true);
		expect(player.play).not.toHaveBeenCalled();
	});

	it("is unknown until the video loads", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));

		expect(result.current).toBeNull();
	});

	it("gives the duration the player reads when the video loads", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));

		await act(async () =>
			currentVideoPlayer().emit("sourceLoad", { duration: FIVE_MINUTES }),
		);

		expect(result.current).toBe(FIVE_MINUTES);
	});

	it("takes the duration when the video is ready, if it only knows it then", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));
		const player = currentVideoPlayer();

		await act(async () => {
			player.duration = FIVE_MINUTES;
			player.emit("statusChange", { status: "readyToPlay" });
		});

		expect(result.current).toBe(FIVE_MINUTES);
	});

	it("keeps the duration already read when the ready player still reports none", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));
		const player = currentVideoPlayer();
		await act(async () =>
			player.emit("sourceLoad", { duration: FIVE_MINUTES }),
		);

		await act(async () =>
			player.emit("statusChange", { status: "readyToPlay" }),
		);

		expect(result.current).toBe(FIVE_MINUTES);
	});

	it("ignores the other status changes", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));
		const player = currentVideoPlayer();

		await act(async () => {
			player.duration = FIVE_MINUTES;
			player.emit("statusChange", { status: "loading" });
		});

		expect(result.current).toBeNull();
	});

	it("is unknown when the video does not load, as without network", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));
		const player = currentVideoPlayer();
		await act(async () =>
			player.emit("sourceLoad", { duration: FIVE_MINUTES }),
		);

		await act(async () => player.emit("statusChange", { status: "error" }));

		expect(result.current).toBeNull();
	});

	it("is unknown for a video without a defined end", async () => {
		const { result } = await renderHook(() => useVideoDuration(VIDEO_URL));

		await act(async () =>
			currentVideoPlayer().emit("sourceLoad", { duration: Number.NaN }),
		);

		expect(result.current).toBeNull();
	});

	it("loads nothing without a video", async () => {
		const { result } = await renderHook(() => useVideoDuration(null));

		expect(currentVideoPlayer().source).toBeNull();
		expect(result.current).toBeNull();
	});

	it("stops listening to the player when it leaves the screen", async () => {
		const { unmount } = await renderHook(() => useVideoDuration(VIDEO_URL));
		const player = currentVideoPlayer();

		await unmount();

		expect(player.listenerCount("sourceLoad")).toBe(0);
		expect(player.listenerCount("statusChange")).toBe(0);
	});
});
