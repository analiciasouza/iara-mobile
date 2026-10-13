import { useQuery } from "@tanstack/react-query";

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

/** Invalida o refresh no backend, para ele não valer depois que o aparelho o descartar. */
export async function revokeRefreshToken(refresh: string): Promise<void> {
	await apiRequest("post", "/auth/logout/", { body: { refresh } });
}
