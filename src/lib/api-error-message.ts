import { ApiError, type ApiErrorCode } from "@/api/client";

// Texto do app para quando o backend não mandou mensagem (ou o erro nasceu no app, sem
// resposta). Cada um diz o que houve e o que a pessoa pode fazer.
const FALLBACK_MESSAGE_BY_CODE: Record<ApiErrorCode, string> = {
	VALIDATION: "Confira os dados informados e tente novamente.",
	UNAUTHENTICATED: "Sua sessão expirou. Entre novamente para continuar.",
	FORBIDDEN: "Você não tem permissão para acessar este conteúdo.",
	NOT_FOUND: "Não encontramos este item. Ele pode ter sido removido.",
	RATE_LIMITED: "Você atingiu o limite de gerações de hoje",
	INTERNAL_ERROR:
		"Tivemos um problema no servidor. Tente novamente em instantes.",
	NETWORK_UNAVAILABLE:
		"Sem conexão com a internet. Verifique sua rede e tente novamente.",
	UNEXPECTED_RESPONSE:
		"Não foi possível carregar as informações. Tente novamente em instantes.",
};

// Para a tela que está sem rede e sem dado em cache: a busca fica pausada, e não há exceção
// de onde tirar a mensagem.
export const OFFLINE_MESSAGE = FALLBACK_MESSAGE_BY_CODE.NETWORK_UNAVAILABLE;

export const UNKNOWN_ERROR_MESSAGE =
	"Algo deu errado. Tente novamente em instantes.";

/**
 * Único lugar que transforma um erro em texto de tela. Nunca devolve `code`, status HTTP nem
 * o texto da exceção: só a mensagem do backend (que já vem em pt-BR) ou um texto do app.
 */
export function apiErrorMessage(error: unknown): string {
	if (!(error instanceof ApiError)) {
		return UNKNOWN_ERROR_MESSAGE;
	}

	return error.userMessage ?? FALLBACK_MESSAGE_BY_CODE[error.code];
}
