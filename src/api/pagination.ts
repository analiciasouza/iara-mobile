type Page<Item> = {
	next?: string | null;
	results: Item[];
};

const FIRST_PAGE = 1;

/**
 * Busca uma listagem paginada da API inteira, página por página, e devolve os itens na ordem em
 * que chegaram. Só para a listagem que a tela precisa ver completa porque o backend ainda não
 * aceita o filtro que ela usa; as demais pedem uma página por vez.
 */
export async function fetchAllPages<Item>(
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
