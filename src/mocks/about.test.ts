import { MOCKED_CREDIT_GROUPS } from "./about";

describe("MOCKED_CREDIT_GROUPS", () => {
	it("follows the groups of the design, in order, with the text correction of the PDF", () => {
		expect(MOCKED_CREDIT_GROUPS.map(({ title }) => title)).toEqual([
			"Professores e Pesquisadores envolvidos:",
			"Desenvolvedores responsáveis:",
			"Designers:",
			"Colaboração:",
		]);
	});

	it("keeps the provisional names of the design, in the same quantity", () => {
		expect(MOCKED_CREDIT_GROUPS.map(({ names }) => names)).toEqual([
			["Nome", "Nome", "Nome"],
			["Nome", "Nome", "Nome"],
			["Nome", "Nome"],
			[],
		]);
	});
});
