import { CREDIT_GROUPS } from "./about-credits";

describe("CREDIT_GROUPS", () => {
	it("lists the credit groups in order, with the text correction of the PDF", () => {
		expect(CREDIT_GROUPS.map(({ title }) => title)).toEqual([
			"Professores e Pesquisadores envolvidos:",
			"Desenvolvedores responsáveis:",
		]);
	});

	it("lists the names of each group", () => {
		expect(CREDIT_GROUPS.map(({ names }) => names)).toEqual([
			["Wagner Palmeira", "Vinicius Cursino"],
			["Ana Lícia de Souza Bispo", "Marcela do Nascimento Lima"],
		]);
	});

	it("never repeats a name inside a group, because the screen uses the name as key", () => {
		for (const { names } of CREDIT_GROUPS) {
			expect(new Set(names).size).toBe(names.length);
		}
	});
});
