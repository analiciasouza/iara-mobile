import {
	type InfiniteData,
	type QueryClient,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiRequest } from "./client";
import { fetchAllPages } from "./pagination";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type LessonPlan = components["schemas"]["LessonPlan"];
export type LessonPlanStatus = components["schemas"]["StatusEnum"];
export type LessonPlanPage = components["schemas"]["PaginatedLessonPlanList"];

const FIRST_PAGE = 1;

export function fetchLessonPlansPage(page: number): Promise<LessonPlanPage> {
	return apiRequest("get", "/lesson-plans/", { query: { page } });
}

export function fetchAllLessonPlans(): Promise<LessonPlan[]> {
	return fetchAllPages(fetchLessonPlansPage);
}

export async function deleteLessonPlan(id: string): Promise<void> {
	await apiRequest("delete", "/lesson-plans/{id}/", { pathParams: { id } });
}

/**
 * Lista de planos, uma página por vez: a seguinte só é pedida quando a tela chama
 * `fetchNextPage`. O tamanho da página é o padrão do backend.
 */
export function useLessonPlans() {
	return useInfiniteQuery({
		queryKey: queryKeys.lessonPlansList,
		queryFn: ({ pageParam }) => fetchLessonPlansPage(pageParam),
		initialPageParam: FIRST_PAGE,
		// Página vazia encerra a lista mesmo com `next` preenchido: sem isso, uma resposta fora do
		// contrato prenderia a tela pedindo páginas sem fim.
		getNextPageParam: (lastPage, _pages, lastPageNumber) =>
			lastPage.next && lastPage.results.length > 0
				? lastPageNumber + 1
				: undefined,
	});
}

/**
 * Todos os planos, de todas as páginas. É a lista de quem vincula um plano a uma aula: a lista
 * suspensa precisa de todas as opções, e o título do plano vinculado sai daqui porque o detalhe
 * do plano ainda não é lido da API (`TODO.md` 5.14).
 */
export function useAllLessonPlans() {
	return useQuery({
		queryKey: queryKeys.lessonPlansAll,
		queryFn: fetchAllLessonPlans,
	});
}

/** Plano que já está em alguma página da lista em cache, para quem abre o detalhe a partir dela. */
export function findCachedLessonPlan(
	queryClient: QueryClient,
	id: string,
): LessonPlan | undefined {
	return queryClient
		.getQueryData<InfiniteData<LessonPlanPage>>(queryKeys.lessonPlansList)
		?.pages.flatMap((page) => page.results)
		.find((plan) => plan.id === id);
}

export function useDeleteLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteLessonPlan,
		// A chave da lista é prefixo das páginas e dos detalhes: tudo o que mostra o plano
		// excluído é buscado de novo.
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: queryKeys.lessonPlans }),
	});
}
