import {
	COLD_WAR,
	COLD_WAR_REFINED,
	ORPHAN_REFINEMENT,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import {
	canRetryLessonPlan,
	isRefinedLessonPlan,
} from "./lesson-plan-refinement";

describe("isRefinedLessonPlan", () => {
	it("is false for an original plan", () => {
		expect(isRefinedLessonPlan(COLD_WAR)).toBe(false);
	});

	it("is true for a refined version", () => {
		expect(isRefinedLessonPlan(COLD_WAR_REFINED)).toBe(true);
	});

	it("is still true when the original was deleted", () => {
		expect(isRefinedLessonPlan(ORPHAN_REFINEMENT)).toBe(true);
	});

	it("is false for a plan persisted in the cache before the field existed", () => {
		const { refinement_instructions: _absent, ...oldCachedPlan } = COLD_WAR;

		expect(isRefinedLessonPlan(JSON.parse(JSON.stringify(oldCachedPlan)))).toBe(
			false,
		);
	});
});

describe("canRetryLessonPlan", () => {
	it("allows a new attempt on an original plan, which never has an origin", () => {
		expect(canRetryLessonPlan(VARGAS_ERA)).toBe(true);
	});

	it("allows a new attempt on a refined version that still has its origin", () => {
		expect(canRetryLessonPlan(COLD_WAR_REFINED)).toBe(true);
	});

	it("does not allow a new attempt on a refined version that lost its origin", () => {
		expect(canRetryLessonPlan(ORPHAN_REFINEMENT)).toBe(false);
	});
});
