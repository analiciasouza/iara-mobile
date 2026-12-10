import { meetsEveryPasswordRule, PASSWORD_RULES } from "./password-rules";

function metRuleIds(password: string) {
	return PASSWORD_RULES.filter((rule) => rule.isMet(password)).map(
		({ id }) => id,
	);
}

describe("password rules", () => {
	it("lists the five requirements of the design, in order", () => {
		expect(PASSWORD_RULES.map(({ label }) => label)).toEqual([
			"Mínimo de 8 caracteres",
			"Uma letra maiúscula",
			"Uma letra minúscula",
			"Um número",
			"Um caractere especial (@, #, %, &, $)",
		]);
	});

	it("meets no rule with an empty password", () => {
		expect(metRuleIds("")).toEqual([]);
	});

	it.each([
		{ password: "--------", met: ["min-length", "special-character"] },
		{ password: "A", met: ["uppercase"] },
		{ password: "a", met: ["lowercase"] },
		{ password: "7", met: ["digit"] },
		{ password: "@", met: ["special-character"] },
		{ password: "É", met: ["uppercase"] },
		{ password: "ç", met: ["lowercase"] },
	])("meets $met with $password", ({ password, met }) => {
		expect(metRuleIds(password)).toEqual(met);
	});

	it("needs eight characters, not seven", () => {
		expect(metRuleIds("1234567")).not.toContain("min-length");
		expect(metRuleIds("12345678")).toContain("min-length");
	});

	it("does not count a space as a special character", () => {
		expect(metRuleIds(" ")).toEqual([]);
	});

	it.each(["@", "#", "%", "&", "$"])(
		"accepts %s, shown in the design, as a special character",
		(character) => {
			expect(metRuleIds(character)).toEqual(["special-character"]);
		},
	);

	it("accepts a password that meets every rule", () => {
		expect(meetsEveryPasswordRule("Senha@123")).toBe(true);
	});

	it.each([
		{ missing: "length", password: "Se@1" },
		{ missing: "uppercase letter", password: "senha@123" },
		{ missing: "lowercase letter", password: "SENHA@123" },
		{ missing: "digit", password: "Senha@abc" },
		{ missing: "special character", password: "Senha1234" },
	])("refuses a password without the $missing", ({ password }) => {
		expect(meetsEveryPasswordRule(password)).toBe(false);
	});
});
