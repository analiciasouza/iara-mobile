// O `expo-video` é módulo nativo e não existe no Jest. Este mock entrega um player de mentira,
// que guarda o estado em memória e emite os mesmos eventos do real, e um `VideoView` vazio.
// O teste alcança os players criados por `mockVideoPlayers` e fala pelo aparelho com `emit`.
const React = require("react");
const { View } = require("react-native");

const mockVideoPlayers = [];

function createMockVideoPlayer(source) {
	const listeners = new Map();
	let muted = false;

	const player = {
		source,
		status: "idle",
		playing: false,
		currentTime: 0,
		duration: 0,
		timeUpdateEventInterval: 0,
		get muted() {
			return muted;
		},
		set muted(nextMuted) {
			muted = nextMuted;
			player.emit("mutedChange", { muted: nextMuted });
		},
		play: jest.fn(() => {
			player.playing = true;
			player.emit("playingChange", { isPlaying: true });
		}),
		pause: jest.fn(() => {
			player.playing = false;
			player.emit("playingChange", { isPlaying: false });
		}),
		replay: jest.fn(() => {
			player.currentTime = 0;
			player.playing = true;
			player.emit("playingChange", { isPlaying: true });
		}),
		replaceAsync: jest.fn(async (nextSource) => {
			player.source = nextSource;
		}),
		addListener: (eventName, listener) => {
			const eventListeners = listeners.get(eventName) ?? new Set();
			eventListeners.add(listener);
			listeners.set(eventName, eventListeners);
			return { remove: () => eventListeners.delete(listener) };
		},
		emit: (eventName, payload) => {
			for (const listener of listeners.get(eventName) ?? []) {
				listener(payload);
			}
		},
		listenerCount: (eventName) => listeners.get(eventName)?.size ?? 0,
	};

	return player;
}

function useVideoPlayer(source, setup) {
	const playerRef = React.useRef(null);
	if (playerRef.current === null) {
		playerRef.current = createMockVideoPlayer(source);
		setup?.(playerRef.current);
		mockVideoPlayers.push(playerRef.current);
	}
	return playerRef.current;
}

function VideoView() {
	return React.createElement(View, { testID: "video-view" });
}

module.exports = { mockVideoPlayers, useVideoPlayer, VideoView };
