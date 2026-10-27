import { useInfiniteQuery } from "@tanstack/react-query";

import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

// O nome evita confusão com o `Notification` global da web.
export type AppNotification = components["schemas"]["Notification"];
export type NotificationPage =
	components["schemas"]["PaginatedNotificationList"];

const FIRST_PAGE = 1;

export function fetchNotificationsPage(
	page: number,
): Promise<NotificationPage> {
	return apiRequest("get", "/notifications/", { query: { page } });
}

type NotificationsOptions = {
	// A lista só é buscada quando o sino é aberto: o Início não paga a requisição a cada visita.
	enabled?: boolean;
};

/**
 * Notificações do sino, da mais recente à mais antiga, uma página por vez: a seguinte só é
 * pedida quando a tela chama `fetchNextPage`. A lista cresce a cada lembrete e a cada plano
 * gerado, então buscar todas as páginas de uma vez custaria uma requisição por página.
 */
export function useNotifications({
	enabled = true,
}: NotificationsOptions = {}) {
	return useInfiniteQuery({
		queryKey: queryKeys.notifications,
		queryFn: ({ pageParam }) => fetchNotificationsPage(pageParam),
		initialPageParam: FIRST_PAGE,
		enabled,
		// Página vazia encerra a lista mesmo com `next` preenchido: sem isso, uma resposta fora do
		// contrato prenderia a tela pedindo páginas sem fim.
		getNextPageParam: (lastPage, _pages, lastPageNumber) =>
			lastPage.next && lastPage.results.length > 0
				? lastPageNumber + 1
				: undefined,
	});
}
