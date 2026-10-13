import {
	COLD_WAR,
	ETHICS,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { lessonPlanOptions, lessonPlanTitle } from "./lesson-plan-options";

describe("lessonPlanOptions", () => {
	it("turns each plan into an option named by its title, valued by its id", () => {
		expect(lessonPlanOptions([COLD_WAR, ETHICS])).toEqual([
			{ label: COLD_WAR.title, value: COLD_WAR.id },
			{ label: ETHICS.title, value: ETHICS.id },
		]);
	});

	it("keeps the order of the given plans", () => {
		const labels = lessonPlanOptions([VARGAS_ERA, COLD_WAR]).map(
			({ label }) => label,
		);

		expect(labels).toEqual([VARGAS_ERA.title, COLD_WAR.title]);
	});

	it("has no option when there is no plan", () => {
		expect(lessonPlanOptions([])).toEqual([]);
	});
});

describe("lessonPlanTitle", () => {
	it("is the title of the plan with the given id", () => {
		expect(lessonPlanTitle([COLD_WAR, ETHICS], ETHICS.id)).toBe(ETHICS.title);
	});

	it("is nothing for a lesson without a plan", () => {
		expect(lessonPlanTitle([COLD_WAR, ETHICS], null)).toBeNull();
	});

	it("is nothing when the plan is not among the given ones", () => {
		expect(lessonPlanTitle([COLD_WAR], ETHICS.id)).toBeNull();
		expect(lessonPlanTitle([], ETHICS.id)).toBeNull();
	});
});
