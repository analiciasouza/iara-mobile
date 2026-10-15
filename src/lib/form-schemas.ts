import { z } from "zod";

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
