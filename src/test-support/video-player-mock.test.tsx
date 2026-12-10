import { render } from "@testing-library/react-native";
import { useVideoPlayer } from "expo-video";

import {
	createdVideoPlayers,
	currentPlaybackVideoPlayer,
	currentVideoPlayer,
	loadVideoDuration,
	playbackVideoPlayers,
	resetVideoPlayers,
} from "./video-player-mock";

function PlayerHost({ source }: { source: string }) {
	useVideoPlayer(source);
	return null;
}

describe("video player mock", () => {
	beforeEach(() => {
		resetVideoPlayers();
	});

	it("has no current player before the app creates one", () => {
		expect(createdVideoPlayers()).toHaveLength(0);
		expect(() => currentVideoPlayer()).toThrow("no video player was created");
	});

	it("gives the last player the app created", async () => {
		await render(<PlayerHost source="first.mp4" />);
		await render(<PlayerHost source="second.mp4" />);

		expect(createdVideoPlayers()).toHaveLength(2);
		expect(currentVideoPlayer().source).toBe("second.mp4");
	});

	it("keeps one player for the life of the screen", async () => {
		const { rerender } = await render(<PlayerHost source="first.mp4" />);

		await rerender(<PlayerHost source="first.mp4" />);

		expect(createdVideoPlayers()).toHaveLength(1);
	});

	it("tracks playback, sound and listeners like the real player", async () => {
		await render(<PlayerHost source="first.mp4" />);
		const player = currentVideoPlayer();
		const onMuted = jest.fn();
		const subscription = player.addListener("mutedChange", onMuted);

		player.play();
		expect(player.playing).toBe(true);
		player.pause();
		expect(player.playing).toBe(false);
		player.replay();
		expect(player.playing).toBe(true);
		await player.replaceAsync("other.mp4");
		expect(player.source).toBe("other.mp4");

		player.muted = true;
		expect(player.muted).toBe(true);
		expect(onMuted).toHaveBeenCalledWith({ muted: true });
		expect(player.listenerCount("mutedChange")).toBe(1);

		subscription.remove();
		player.emit("mutedChange", { muted: false });
		expect(onMuted).toHaveBeenCalledTimes(1);
		expect(player.listenerCount("mutedChange")).toBe(0);
		expect(player.listenerCount("playToEnd")).toBe(0);
	});

	it("loads the duration in every player of the file, and only in those", async () => {
		await render(<PlayerHost source="first.mp4" />);
		await render(<PlayerHost source="second.mp4" />);
		const [first, second] = createdVideoPlayers();
		const onLoad = jest.fn();
		first.addListener("sourceLoad", onLoad);

		loadVideoDuration("first.mp4", 300);

		expect(first.duration).toBe(300);
		expect(onLoad).toHaveBeenCalledWith({ duration: 300 });
		expect(second.duration).toBe(0);
	});

	it("tells the players that play apart from the ones that only read the duration", async () => {
		await render(<PlayerHost source="first.mp4" />);
		expect(playbackVideoPlayers()).toHaveLength(0);
		expect(() => currentPlaybackVideoPlayer()).toThrow(
			"no playback video player was created",
		);
		await render(<PlayerHost source="second.mp4" />);
		currentVideoPlayer().timeUpdateEventInterval = 0.5;
		await render(<PlayerHost source="third.mp4" />);

		expect(playbackVideoPlayers().map((player) => player.source)).toEqual([
			"second.mp4",
		]);
		expect(currentPlaybackVideoPlayer().source).toBe("second.mp4");
	});
});
