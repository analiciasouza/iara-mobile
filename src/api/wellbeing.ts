import {
	keepPreviousData,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { newestCachedItem } from "./cached-item";
import { apiRequest } from "./client";
import { fetchAllPages } from "./pagination";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type WellbeingCategory = components["schemas"]["WellbeingCategory"];
export type WellbeingModule = components["schemas"]["WellbeingModule"];
export type WellbeingMedia = components["schemas"]["WellbeingMedia"];
export type WellbeingMediaKind = components["schemas"]["KindEnum"];

// As duas listagens são buscadas em todas as páginas: a tela mostra as categorias e os módulos
// da categoria de uma vez, sem carregar mais ao rolar.
export function fetchWellbeingCategories(): Promise<WellbeingCategory[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/wellbeing/categories/", { query: { page } }),
	);
}

/** Módulos da categoria, de todas as páginas; sem categoria (`null`), todos os módulos. */
export function fetchWellbeingModules(
	categoryId: string | null = null,
): Promise<WellbeingModule[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/wellbeing/modules/", {
			query: { page, category: categoryId ?? undefined },
		}),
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

/**
 * Módulos da categoria (`null` para "Todos"). Ao trocar de categoria, a lista anterior fica na
 * tela até a nova chegar.
 */
export function useWellbeingModules(categoryId: string | null = null) {
	return useQuery({
		queryKey: queryKeys.wellbeingModulesList(categoryId),
		queryFn: () => fetchWellbeingModules(categoryId),
		placeholderData: keepPreviousData,
	});
}

export function useWellbeingModule(id: string) {
	const queryClient = useQueryClient();
	const cachedModule = () =>
		newestCachedItem<WellbeingModule>(
			queryClient,
			queryKeys.wellbeingModuleLists,
			id,
		);

	return useQuery({
		queryKey: queryKeys.wellbeingModule(id),
		queryFn: () => fetchWellbeingModule(id),
		// A listagem devolve o módulo inteiro (mesmo tipo do detalhe): quem já viu uma lista abre o
		// detalhe na hora, e sem rede. A idade do dado é a da lista, para ele ser atualizado no
		// prazo normal.
		initialData: () => cachedModule()?.item,
		initialDataUpdatedAt: () => cachedModule()?.updatedAt,
	});
}
