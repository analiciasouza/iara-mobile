import { useQuery } from "@tanstack/react-query";

import type { UtcWindow } from "@/lib/dates";

import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type DailySummary = components["schemas"]["DailySummary"];

/**
 * Os três números de "Atividade do dia" na janela: planos criados, aulas sem as canceladas e
 * atividades marcadas. Quem conta é o backend; a janela é a mesma de `GET /schedule/lessons/`.
 */
export function fetchDailySummary(window: UtcWindow): Promise<DailySummary> {
	return apiRequest("get", "/reports/daily-summary/", {
		query: {
			starts_after: window.startsAfter,
			starts_before: window.startsBefore,
		},
	});
}

export function useDailySummary(window: UtcWindow) {
	return useQuery({
		queryKey: queryKeys.dailySummary(window),
		queryFn: () => fetchDailySummary(window),
	});
}
