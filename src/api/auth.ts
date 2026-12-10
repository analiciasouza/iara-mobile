import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiRequest } from "./client";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type Credentials = Pick<
	components["schemas"]["TokenObtainPair"],
	"email" | "password"
>;

export type TokenPair = Pick<
	components["schemas"]["TokenRefresh"],
	"access" | "refresh"
>;

export type CurrentUser = components["schemas"]["Me"];

// Só o nome: a troca da foto ficou para depois, e o `photo` do schema é arquivo (`multipart`).
export type CurrentUserChanges = Pick<
	components["schemas"]["PatchedMeUpdate"],
	"name"
>;

/** Login. É anônima: aqui o 401 significa credencial inválida e não pode acionar a renovação. */
export async function requestTokenPair(
	credentials: Credentials,
): Promise<TokenPair> {
	const { access, refresh } = await apiRequest("post", "/auth/token/", {
		body: credentials,
		anonymous: true,
	});
	return { access, refresh };
}

/**
 * Troca o refresh por um par novo. O backend rotaciona: o refresh enviado deixa de valer, e o
 * par devolvido precisa ser gravado inteiro.
 */
export async function refreshTokenPair(refresh: string): Promise<TokenPair> {
	const renewed = await apiRequest("post", "/auth/token/refresh/", {
		body: { refresh },
		anonymous: true,
	});
	return { access: renewed.access, refresh: renewed.refresh };
}

export function fetchCurrentUser(): Promise<CurrentUser> {
	return apiRequest("get", "/auth/me/");
}

/** Usuário da sessão. O login já deixa o dado em cache, na mesma chave. */
export function useCurrentUser() {
	return useQuery({ queryKey: queryKeys.me, queryFn: fetchCurrentUser });
}

/** Altera os dados do usuário logado e devolve o perfil inteiro, já atualizado. */
export function updateCurrentUser({
	name,
}: CurrentUserChanges): Promise<CurrentUser> {
	return apiRequest("patch", "/auth/me/", { body: { name } });
}

/** Configurações → "Alterar Meus Dados". A resposta vira o usuário em cache, sem nova busca. */
export function useUpdateCurrentUser() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateCurrentUser,
		onSuccess: (user) => queryClient.setQueryData(queryKeys.me, user),
	});
}

/** Invalida o refresh no backend, para ele não valer depois que o aparelho o descartar. */
export async function revokeRefreshToken(refresh: string): Promise<void> {
	await apiRequest("post", "/auth/logout/", { body: { refresh } });
}
