import { useMutation } from "@tanstack/react-query";

import { apiRequest } from "./client";
import type { components } from "./types.gen";

export type PasswordResetRequest =
	components["schemas"]["PasswordResetRequest"];
export type PasswordResetConfirmation =
	components["schemas"]["PasswordResetConfirm"];
export type PasswordChange = components["schemas"]["PasswordChange"];

/**
 * Pede o link de nova senha por e-mail. É anônima, e o backend responde sempre `204`, com ou
 * sem cadastro do e-mail. Pedir de novo é o "reenviar".
 */
export async function requestPasswordReset({
	email,
}: PasswordResetRequest): Promise<void> {
	await apiRequest("post", "/auth/password/reset/", {
		body: { email },
		anonymous: true,
	});
}

/**
 * Define a senha com o `uid` e o `token` do link do e-mail. É anônima: quem abre o link não está
 * logado. Link inválido ou vencido volta em `details.token`.
 */
export async function confirmPasswordReset(
	confirmation: PasswordResetConfirmation,
): Promise<void> {
	await apiRequest("post", "/auth/password/reset/confirm/", {
		body: confirmation,
		anonymous: true,
	});
}

/** Troca a senha de quem está logado. Senha atual errada volta em `details.current_password`. */
export async function changePassword(change: PasswordChange): Promise<void> {
	await apiRequest("post", "/auth/password/", { body: change });
}

/** "Esqueceu a senha?" → "Enviar" e "E-mail enviado" → "Clique aqui para reenviar". */
export function useRequestPasswordReset() {
	return useMutation({ mutationFn: requestPasswordReset });
}

/** "Nova senha" → "Criar nova senha", aberta pelo link do e-mail. */
export function useConfirmPasswordReset() {
	return useMutation({ mutationFn: confirmPasswordReset });
}

/** Configurações → "Alterar Senha". Nada em cache muda com a troca. */
export function useChangePassword() {
	return useMutation({ mutationFn: changePassword });
}
