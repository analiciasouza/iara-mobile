import { useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type WellbeingCategory = components["schemas"]["WellbeingCategory"];
export type WellbeingModule = components["schemas"]["WellbeingModule"];
export type WellbeingMedia = components["schemas"]["WellbeingMedia"];
export type WellbeingMediaKind = components["schemas"]["KindEnum"];

type Page<Item> = {
	next?: string | null;
	results: Item[];
};

const FIRST_PAGE = 1;

// A listagem de módulos não aceita filtro por categoria (`TODO.md` 1.6). Por decisão da usuária
// em 10 de outubro de 2026, o app busca todas as páginas e filtra na tela. Quando o backend
// aceitar o filtro, esta função deixa de ser necessária.
async function fetchAllPages<Item>(
	fetchPage: (page: number) => Promise<Page<Item>>,
): Promise<Item[]> {
	const items: Item[] = [];
	let pageNumber = FIRST_PAGE;
	let hasNextPage = true;

	while (hasNextPage) {
		const page = await fetchPage(pageNumber);
		items.push(...page.results);
		// Página vazia encerra a busca mesmo com `next` preenchido: sem isso, uma resposta fora
		// do contrato prenderia a tela em requisições sem fim.
		hasNextPage = Boolean(page.next) && page.results.length > 0;
		pageNumber += 1;
	}

	return items;
}

export function fetchWellbeingCategories(): Promise<WellbeingCategory[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/wellbeing/categories/", { query: { page } }),
	);
}

export function fetchWellbeingModules(): Promise<WellbeingModule[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/wellbeing/modules/", { query: { page } }),
	);
}

export function fetchWellbeingModule(id: string): Promise<WellbeingModule> {
	return apiRequest("get", "/wellbeing/modules/{id}/", { pathParams: { id } });
}

export function useWellbeingCategories() {
	return useQuery({
		queryKey: queryKeys.wellbeingCategories,
		queryFn: fetchWellbeingCategories,
	});
}

export function useWellbeingModules() {
	return useQuery({
		queryKey: queryKeys.wellbeingModules,
		queryFn: fetchWellbeingModules,
	});
}

export function useWellbeingModule(id: string) {
	const queryClient = useQueryClient();

	return useQuery({
		queryKey: queryKeys.wellbeingModule(id),
		queryFn: () => fetchWellbeingModule(id),
		// A listagem devolve o módulo inteiro (mesmo tipo do detalhe): quem já viu a lista abre o
		// detalhe na hora, e sem rede. A idade do dado é a da lista, para ele ser atualizado no
		// prazo normal.
		initialData: () =>
			queryClient
				.getQueryData<WellbeingModule[]>(queryKeys.wellbeingModules)
				?.find((module) => module.id === id),
		initialDataUpdatedAt: () =>
			queryClient.getQueryState(queryKeys.wellbeingModules)?.dataUpdatedAt,
	});
}
