import { ApiError, type ApiErrorCode } from "@/api/client";

import { UNKNOWN_ERROR_MESSAGE } from "./api-error-message";
import { formApiErrors } from "./form-api-errors";

const FIELDS = ["email", "password"] as const;
const BACKEND_MESSAGE = "Mensagem do backend.";

function apiError(
	code: ApiErrorCode,
	details?: Record<string, string[]>,
	userMessage: string | undefined = BACKEND_MESSAGE,
) {
	return new ApiError({
		code,
		request: "POST /auth/token/",
		details,
		userMessage,
	});
}

describe("formApiErrors", () => {
	it("takes each validation message to its field", () => {
		const error = apiError("VALIDATION", {
			email: ["Informe um e-mail válido."],
			password: ["Este campo é obrigatório."],
		});

		expect(formApiErrors(error, FIELDS)).toEqual({
			fieldErrors: {
				email: "Informe um e-mail válido.",
				password: "Este campo é obrigatório.",
			},
			formMessage: null,
		});
	});

	it("joins the messages of a field that has more than one", () => {
		const error = apiError("VALIDATION", {
			password: ["Muito curta.", "Muito comum."],
		});

		expect(formApiErrors(error, FIELDS).fieldErrors).toEqual({
			password: "Muito curta. Muito comum.",
		});
	});

	it("takes to the form alert what the backend says about a field the form does not have", () => {
		const error = apiError("VALIDATION", {
			email: ["Informe um e-mail válido."],
			non_field_errors: ["Conta desativada."],
			institution: ["Instituição inativa."],
		});

		expect(formApiErrors(error, FIELDS)).toEqual({
			fieldErrors: { email: "Informe um e-mail válido." },
			formMessage: "Conta desativada. Instituição inativa.",
		});
	});

	it("uses the backend message when a validation error has no details", () => {
		expect(formApiErrors(apiError("VALIDATION"), FIELDS)).toEqual({
			fieldErrors: {},
			formMessage: BACKEND_MESSAGE,
		});
	});

	it("keeps out of the fields the details of an error that is not a validation one", () => {
		const error = apiError("FORBIDDEN", { email: ["Sem permissão."] });

		expect(formApiErrors(error, FIELDS)).toEqual({
			fieldErrors: {},
			formMessage: BACKEND_MESSAGE,
		});
	});

	it("uses the app message when the error did not come from the backend", () => {
		const error = new ApiError({
			code: "NETWORK_UNAVAILABLE",
			request: "POST /auth/token/",
		});

		expect(formApiErrors(error, FIELDS).formMessage).toBe(
			"Sem conexão com a internet. Verifique sua rede e tente novamente.",
		);
	});

	it("never shows the text of an unknown exception", () => {
		const { formMessage } = formApiErrors(new Error("boom"), FIELDS);

		expect(formMessage).toBe(UNKNOWN_ERROR_MESSAGE);
	});
});
