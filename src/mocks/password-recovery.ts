// TODO: mock. A API não tem recuperação de senha (`TODO.md` 1.1): nenhuma destas ações chama a
// rede, nenhum e-mail é enviado e a senha não muda. Quando o backend entregar os endpoints, os
// três hooks passam para `src/api/` com a mesma forma (`useMutation`), e as telas só trocam o
// import.
import { useMutation } from "@tanstack/react-query";

type PasswordResetLinkRequest = {
	email: string;
};

type NewPasswordRequest = {
	password: string;
};

// Tempo de uma resposta de rede comum: sem ele a tela nunca mostraria o envio em andamento.
export const SIMULATED_RESPONSE_DELAY_MS = 600;

function simulateRequest(): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, SIMULATED_RESPONSE_DELAY_MS);
	});
}

/** Simula o pedido do link de redefinição ("Esqueceu a senha?" → "Enviar"). */
export function useRequestPasswordResetLink() {
	return useMutation({
		mutationFn: (_request: PasswordResetLinkRequest) => simulateRequest(),
	});
}

/** Simula o reenvio do link ("E-mail enviado" → "Clique aqui para reenviar"). */
export function useResendPasswordResetLink() {
	return useMutation({
		mutationFn: (_request: PasswordResetLinkRequest) => simulateRequest(),
	});
}

/** Simula a troca da senha ("Nova senha" → "Criar nova senha"). A senha não é guardada. */
export function useSetNewPassword() {
	return useMutation({
		mutationFn: (_request: NewPasswordRequest) => simulateRequest(),
	});
}
