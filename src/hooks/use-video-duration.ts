import { useEventListener } from "expo";
import { useVideoPlayer } from "expo-video";
import { useState } from "react";

import { knownVideoDuration } from "@/lib/video-duration";

/**
 * Duração do vídeo em segundos, lida do próprio arquivo por um player sem tela, mudo e parado:
 * a API não informa a duração (decisão da usuária de 21 de outubro de 2026, `TODO.md` 1.6).
 * `null` enquanto o vídeo não carrega, sem `sourceUrl`, sem rede ou se ele não carregar.
 * O `useVideoPlayer` libera o player quando o componente sai da tela.
 */
export function useVideoDuration(sourceUrl: string | null): number | null {
	const player = useVideoPlayer(sourceUrl, (createdPlayer) => {
		// O player nunca toca; mudo, ele não disputa o áudio com o que estiver tocando.
		createdPlayer.muted = true;
	});
	const [duration, setDuration] = useState(() =>
		knownVideoDuration(player.duration),
	);

	useEventListener(player, "sourceLoad", (event) =>
		setDuration(knownVideoDuration(event.duration)),
	);
	// Em alguma plataforma a duração só fica certa quando o vídeo está pronto para tocar.
	useEventListener(player, "statusChange", (event) => {
		if (event.status === "error") {
			setDuration(null);
			return;
		}
		const readDuration = knownVideoDuration(player.duration);
		if (event.status === "readyToPlay" && readDuration !== null) {
			setDuration(readDuration);
		}
	});

	return duration;
}
