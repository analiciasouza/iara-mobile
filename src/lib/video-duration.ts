const SECONDS_PER_MINUTE = 60;

/**
 * Duração em segundos, como o player informa, quando ela é utilizável: o player devolve 0 antes
 * de carregar e pode devolver `NaN` ou infinito para um vídeo sem fim definido.
 */
export function knownVideoDuration(seconds: number): number | null {
	return Number.isFinite(seconds) && seconds > 0 ? seconds : null;
}

/**
 * Duração em pt-BR: minutos inteiros, arredondados ao mais próximo ("5 min"; 4 min 30 s viram
 * "5 min"), e, abaixo de um minuto, os segundos ("45 s"). Nunca mostra "0 s".
 */
export function videoDurationLabel(seconds: number): string {
	if (seconds < SECONDS_PER_MINUTE) {
		return `${Math.max(1, Math.round(seconds))} s`;
	}
	return `${Math.round(seconds / SECONDS_PER_MINUTE)} min`;
}
