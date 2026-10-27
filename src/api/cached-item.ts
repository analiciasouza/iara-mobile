import type { QueryClient } from "@tanstack/react-query";

export type CachedItem<Item> = {
	item: Item;
	updatedAt: number;
};

/**
 * Procura o item pelo id nas listas em cache sob o prefixo. As listas devolvem o item inteiro
 * (mesmo tipo do detalhe); se ele está em mais de uma, vale a buscada por último, que traz a
 * versão mais nova.
 */
export function newestCachedItem<Item extends { id: string }>(
	queryClient: QueryClient,
	listsPrefix: readonly unknown[],
	id: string,
): CachedItem<Item> | undefined {
	let newest: CachedItem<Item> | undefined;
	const lists = queryClient.getQueryCache().findAll({ queryKey: listsPrefix });
	for (const { queryKey, state } of lists) {
		const item = queryClient
			.getQueryData<Item[]>(queryKey)
			?.find((cachedItem) => cachedItem.id === id);
		const updatedAt = state.dataUpdatedAt;
		if (item && (!newest || updatedAt > newest.updatedAt)) {
			newest = { item, updatedAt };
		}
	}
	return newest;
}
