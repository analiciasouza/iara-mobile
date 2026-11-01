import { z } from "zod";

import { meetsEveryPasswordRule } from "./password-rules";

// Limite do comentário da avaliação e do pedido de refinamento, os dois textos livres do plano.
export const LESSON_PLAN_TEXT_MAX_LENGTH = 1000;

/**
 * Campo de data ou de hora obrigatório: começa vazio (`null`) e só passa preenchido, já com o
 * tipo `Date` na saída do schema.
 */
export function requiredDate(message: string) {
	return z
		.date()
		.nullable()
		.transform((value, context) => {
			if (value === null) {
				context.issues.push({ code: "custom", message, input: value });
				return z.NEVER;
			}
			return value;
		});
}

/**
 * Senha nova, de "Nova senha" e de "Alterar Senha": obrigatória e com os requisitos da lista. É
 * só o retorno rápido; a política de verdade é a do backend, que responde em `new_password`.
 */
export const newPasswordSchema = z
	.string()
	.min(1, "Informe a nova senha")
	.refine(
		meetsEveryPasswordRule,
		"A senha precisa atender a todos os requisitos da lista",
	);

export const PASSWORDS_DIFFER_MESSAGE =
	"As senhas não são iguais. Digite a mesma senha nos dois campos";
