import { type UseQueryResult, useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import type { LessonPlan, LessonPlanStatus } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";

export const POLLING_INTERVAL_MS = 3000;

// Cerca de 3 minutos (`architecture-mobile.md` §7.1): depois disso o app para de perguntar
// sozinho, para não gastar bateria e dados sem fim.
export const POLLING_GIVE_UP_AFTER_MS = 3 * 60 * 1000;

export function isGenerationInProgress(
	status: LessonPlanStatus | undefined,
): boolean {
	return status === "PENDING" || status === "PROCESSING";
}

export type LessonPlanPolling = UseQueryResult<LessonPlan> & {
	// O plano continua em geração, mas o app desistiu de perguntar sozinho: a tela troca a
	// mensagem e oferece a recarga manual (`refetch`).
	isTakingTooLong: boolean;
};

/**
 * Detalhe do plano com acompanhamento da geração: busca de novo a cada 3 s enquanto o status é
 * `PENDING` ou `PROCESSING` e para nos demais. O intervalo vive aqui, no hook da tela de
 * detalhe, e por isso para quando a tela é fechada; com o app minimizado ele fica suspenso,
 * pelo `focusManager` ligado ao `AppState` em `src/lib/query-client.ts`.
 *
 * Quem busca o plano é recebido por parâmetro: hoje é o mock de `src/mocks/lesson-plans.ts` e,
 * com a API integrada, passa a ser `GET /lesson-plans/{id}/`, sem mudar mais nada.
 */
export function useLessonPlanPolling(
	id: string,
	fetchLessonPlan: (id: string) => Promise<LessonPlan>,
): LessonPlanPolling {
	const [isTakingTooLong, setIsTakingTooLong] = useState(false);

	const query = useQuery({
		queryKey: queryKeys.lessonPlan(id),
		queryFn: () => fetchLessonPlan(id),
		refetchInterval: ({ state }) =>
			!isTakingTooLong && isGenerationInProgress(state.data?.status)
				? POLLING_INTERVAL_MS
				: false,
	});

	const isWaiting = isGenerationInProgress(query.data?.status);

	// O prazo conta do momento em que a tela passa a esperar e não recomeça a cada resposta.
	// Quando a espera acaba (plano pronto, falha ou nova tentativa), a desistência é desfeita.
	useEffect(() => {
		if (!isWaiting) {
			return;
		}
		const giveUpTimer = setTimeout(
			() => setIsTakingTooLong(true),
			POLLING_GIVE_UP_AFTER_MS,
		);
		return () => {
			clearTimeout(giveUpTimer);
			setIsTakingTooLong(false);
		};
	}, [isWaiting]);

	return { ...query, isTakingTooLong };
}
