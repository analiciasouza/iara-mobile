import { ApiError, type ApiErrorCode } from "@/api/client";

import {
	apiErrorMessage,
	OFFLINE_MESSAGE,
	UNKNOWN_ERROR_MESSAGE,
} from "./api-error-message";

const REQUEST = "GET /schedule/lessons/";

const FALLBACK_MESSAGES: { code: ApiErrorCode; message: string }[] = [
	{
		code: "VALIDATION",
		message: "Confira os dados informados e tente novamente.",
	},
	{
		code: "UNAUTHENTICATED",
		message: "Sua sessão expirou. Entre novamente para continuar.",
	},
	{
		code: "FORBIDDEN",
		message: "Você não tem permissão para acessar este conteúdo.",
	},
	{
		code: "NOT_FOUND",
		message: "Não encontramos este item. Ele pode ter sido removido.",
	},
	{
		code: "RATE_LIMITED",
		message: "Você atingiu o limite de gerações de hoje",
	},
	{
		code: "INTERNAL_ERROR",
		message: "Tivemos um problema no servidor. Tente novamente em instantes.",
	},
	{
		code: "NETWORK_UNAVAILABLE",
		message:
			"Sem conexão com a internet. Verifique sua rede e tente novamente.",
	},
	{
		code: "UNEXPECTED_RESPONSE",
		message:
			"Não foi possível carregar as informações. Tente novamente em instantes.",
	},
];

describe("apiErrorMessage", () => {
	it.each(FALLBACK_MESSAGES)(
		"uses the app text for $code when the backend sent no message",
		({ code, message }) => {
			const error = new ApiError({ code, request: REQUEST, status: 500 });

			expect(apiErrorMessage(error)).toBe(message);
		},
	);

	it.each(FALLBACK_MESSAGES)(
		"never shows the code, the status or the exception text for $code",
		({ code }) => {
			const error = new ApiError({ code, request: REQUEST, status: 500 });

			const message = apiErrorMessage(error);

			expect(message).not.toContain(code);
			expect(message).not.toContain("500");
			expect(message).not.toContain(error.message);
			expect(message).not.toContain(REQUEST);
		},
	);

	it("prefers the message the backend wrote for the user", () => {
		const error = new ApiError({
			code: "FORBIDDEN",
			request: REQUEST,
			status: 403,
			userMessage: "Esta aula pertence a outro professor.",
		});

		expect(apiErrorMessage(error)).toBe(
			"Esta aula pertence a outro professor.",
		);
	});

	it.each([
		{ kind: "a plain exception", error: new TypeError("x is not a function") },
		{ kind: "a thrown string", error: "boom" },
		{ kind: "nothing", error: undefined },
		{ kind: "null", error: null },
	])("uses the generic text for $kind, hiding its content", ({ error }) => {
		expect(apiErrorMessage(error)).toBe(UNKNOWN_ERROR_MESSAGE);
	});

	it("has a ready text for the screen that is offline with nothing cached", () => {
		const networkError = new ApiError({
			code: "NETWORK_UNAVAILABLE",
			request: REQUEST,
		});

		expect(OFFLINE_MESSAGE).toBe(
			"Sem conexão com a internet. Verifique sua rede e tente novamente.",
		);
		expect(OFFLINE_MESSAGE).toBe(apiErrorMessage(networkError));
	});
});
