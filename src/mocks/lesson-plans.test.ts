import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { mockedClassOptions, mockedSubjectFilters } from "./lesson-plans";

describe("lesson plans mock", () => {
	it("offers example classes for Selecione a turma", () => {
		expect(mockedClassOptions()).toEqual([
			"1º ano Ensino Médio",
			"2º ano Ensino Médio",
			"3º ano Ensino Médio",
		]);
	});

	describe("subject filters", () => {
		it("counts the loaded plans of each subject, in order of appearance", () => {
			expect(
				mockedSubjectFilters([COLD_WAR, VARGAS_ERA, ETHICS, BRAZIL_EMPIRE]),
			).toEqual([
				{ subject: "Sociologia", planCount: 1 },
				{ subject: "História", planCount: 2 },
				{ subject: "Filosofia", planCount: 1 },
			]);
		});

		it("has no subject when there is no plan", () => {
			expect(mockedSubjectFilters([])).toEqual([]);
		});
	});
});
