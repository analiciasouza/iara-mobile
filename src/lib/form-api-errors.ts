import { ApiError } from "@/api/client";

import { apiErrorMessage } from "./api-error-message";

export type FormApiErrors<Field extends string> = {
	/** Mensagem de cada campo do formulário que o backend recusou. */
	fieldErrors: Partial<Record<Field, string>>;
	/** Mensagem para o alerta do formulário; `null` quando todo o erro coube nos campos. */
	formMessage: string | null;
};

const MESSAGE_SEPARATOR = " ";

function isFormField<Field extends string>(
	name: string,
	fields: readonly Field[],
): name is Field {
	return fields.some((field) => field === name);
}

/**
 * Separa um erro da API entre os campos do formulário e o alerta geral. Só `VALIDATION` com
 * `details` chega aos campos; o que o backend apontar em campo que o formulário não tem vai
 * para o alerta, para não se perder. Todo o resto vira a mensagem de `apiErrorMessage`.
 */
export function formApiErrors<Field extends string>(
	error: unknown,
	fields: readonly Field[],
): FormApiErrors<Field> {
	const details =
		error instanceof ApiError && error.code === "VALIDATION"
			? Object.entries(error.details)
			: [];
	if (details.length === 0) {
		return { fieldErrors: {}, formMessage: apiErrorMessage(error) };
	}

	const fieldErrors: Partial<Record<Field, string>> = {};
	const unmatchedMessages: string[] = [];
	for (const [name, messages] of details) {
		if (isFormField(name, fields)) {
			fieldErrors[name] = messages.join(MESSAGE_SEPARATOR);
		} else {
			unmatchedMessages.push(...messages);
		}
	}

	return {
		fieldErrors,
		formMessage:
			unmatchedMessages.length > 0
				? unmatchedMessages.join(MESSAGE_SEPARATOR)
				: null,
	};
}
