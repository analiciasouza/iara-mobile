import { z } from "zod";

import { newPasswordSchema, requiredDate } from "./form-schemas";

const MESSAGE = "Informe a data";

describe("requiredDate", () => {
	const schema = z.object({ day: requiredDate(MESSAGE) });

	it("passes a filled date through", () => {
		const day = new Date(2026, 8, 14);

		expect(schema.parse({ day })).toEqual({ day });
	});

	it("refuses an empty field with the given message, on the field", () => {
		const result = schema.safeParse({ day: null });

		expect(result.success).toBe(false);
		expect(result.error?.issues).toEqual([
			expect.objectContaining({ message: MESSAGE, path: ["day"] }),
		]);
	});

	it("refuses what is not a date", () => {
		expect(schema.safeParse({ day: "2026-09-14" }).success).toBe(false);
	});
});

describe("newPasswordSchema", () => {
	function messagesOf(password: string) {
		const result = newPasswordSchema.safeParse(password);
		return result.success
			? []
			: result.error.issues.map(({ message }) => message);
	}

	it("asks for the password when it is empty", () => {
		expect(messagesOf("")).toContain("Informe a nova senha");
	});

	it("refuses a password that misses a rule of the list", () => {
		expect(messagesOf("senha123")).toEqual([
			"A senha precisa atender a todos os requisitos da lista",
		]);
	});

	it("accepts a password that meets every rule", () => {
		expect(messagesOf("Senha@123")).toEqual([]);
	});
});
