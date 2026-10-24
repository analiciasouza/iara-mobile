// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Dá tipo ao player de mentira de `__mocks__/expo-video.js`, que o teste usa para falar pelo
// aparelho: emitir os eventos do player e conferir o que a tela mandou fazer.
import * as ExpoVideo from "expo-video";

type MockVideoPlayerEvent =
	| "statusChange"
	| "playingChange"
	| "mutedChange"
	| "sourceLoad"
	| "timeUpdate"
	| "playToEnd";

export type MockVideoPlayer = {
	// `null` no player criado sem vídeo.
	source: string | null;
	status: string;
	playing: boolean;
	muted: boolean;
	currentTime: number;
	duration: number;
	timeUpdateEventInterval: number;
	play: jest.Mock;
	pause: jest.Mock;
	replay: jest.Mock;
	replaceAsync: jest.Mock<Promise<void>, [string]>;
	addListener: (
		eventName: MockVideoPlayerEvent,
		listener: (payload: unknown) => void,
	) => { remove: () => void };
	emit: (eventName: MockVideoPlayerEvent, payload?: unknown) => void;
	listenerCount: (eventName: MockVideoPlayerEvent) => number;
};

type ExpoVideoMock = {
	mockVideoPlayers: MockVideoPlayer[];
};

// No Jest, `expo-video` é o mock de `__mocks__/`, que exporta a lista de players além da API
// do pacote. O tipo do pacote real não conhece essa lista: daí a conversão.
export function createdVideoPlayers(): MockVideoPlayer[] {
	return (ExpoVideo as unknown as ExpoVideoMock).mockVideoPlayers;
}

/** O player da tela que está aberta: o último que o app criou. */
export function currentVideoPlayer(): MockVideoPlayer {
	const player = createdVideoPlayers().at(-1);
	if (!player) {
		throw new Error("no video player was created");
	}
	return player;
}

/** Esquece os players dos testes anteriores. */
export function resetVideoPlayers(): void {
	createdVideoPlayers().length = 0;
}

/**
 * Faz cada player que o app criou para o arquivo avisar que carregou, com a duração dada: é o
 * que o aparelho faz quando o vídeo abre. O teste chama dentro de `act`.
 */
export function loadVideoDuration(sourceUrl: string, seconds: number): void {
	for (const player of createdVideoPlayers()) {
		if (player.source === sourceUrl) {
			player.duration = seconds;
			player.emit("sourceLoad", { duration: seconds });
		}
	}
}

/**
 * Players que tocam o vídeo na tela, sem os que só leem a duração: só o player com controles
 * pede o aviso do tempo atual (`timeUpdateEventInterval`), que move a barra de progresso.
 */
export function playbackVideoPlayers(): MockVideoPlayer[] {
	return createdVideoPlayers().filter(
		(player) => player.timeUpdateEventInterval > 0,
	);
}

/** O player com controles da tela aberta: o último que o app criou para tocar. */
export function currentPlaybackVideoPlayer(): MockVideoPlayer {
	const player = playbackVideoPlayers().at(-1);
	if (!player) {
		throw new Error("no playback video player was created");
	}
	return player;
}
