import type { UseQueryResult } from "@tanstack/react-query";

import { apiErrorMessage, OFFLINE_MESSAGE } from "@/lib/api-error-message";

import { useIsOnline } from "./use-is-online";

type ScreenQuery = Pick<
	UseQueryResult<unknown>,
	"data" | "isError" | "error" | "isFetching" | "refetch"
>;

export type QueryScreenState =
	// Buscando pela primeira vez, sem nada em cache para mostrar.
	| { kind: "loading" }
	// Sem dado para mostrar: a busca falhou, ou o aparelho está sem rede e a busca nem saiu.
	| { kind: "error"; message: string; retry: () => void; isRetrying: boolean }
	// Há dado. `isOffline` diz que ele veio do cache e pode estar desatualizado.
	| { kind: "ready"; isOffline: boolean };

/**
 * Decide o estado de uma tela a partir das buscas de que ela depende, na ordem da skill
 * `screen-states`. Dado em cache sempre vence: erro ou falta de rede só tomam a tela quando
 * falta o dado de alguma busca.
 */
export function useQueryScreenState(
	queries: readonly ScreenQuery[],
): QueryScreenState {
	const isOnline = useIsOnline();
	const missing = queries.filter((query) => query.data === undefined);

	if (missing.length === 0) {
		return { kind: "ready", isOffline: !isOnline };
	}

	const failed = missing.find((query) => query.isError);
	if (failed || !isOnline) {
		return {
			kind: "error",
			message: failed ? apiErrorMessage(failed.error) : OFFLINE_MESSAGE,
			retry: () => {
				for (const query of missing) {
					query.refetch();
				}
			},
			isRetrying: isOnline && missing.some((query) => query.isFetching),
		};
	}

	return { kind: "loading" };
}
