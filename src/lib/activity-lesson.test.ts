import { HISTORY, PHILOSOPHY } from "@/test-support/lesson-fixtures";

import { activityLessonText, activityTypeLabel } from "./activity-lesson";

describe("activityTypeLabel", () => {
	it("is Com aula when a lesson is linked", () => {
		expect(activityTypeLabel(HISTORY.id)).toBe("Com aula");
	});

	it("is Avulsa without a lesson", () => {
		expect(activityTypeLabel(null)).toBe("Avulsa");
	});
});

describe("activityLessonText", () => {
	it("shows the subject and the class of the linked lesson", () => {
		expect(activityLessonText(HISTORY.id, [PHILOSOPHY, HISTORY])).toBe(
			"História – 2º Médio A • Sala 3",
		);
	});

	it("says Avulsa without a lesson", () => {
		expect(activityLessonText(null, [HISTORY])).toBe("Avulsa");
	});

	it("says the lesson is unavailable when it is not among the loaded ones", () => {
		expect(activityLessonText(HISTORY.id, [PHILOSOPHY])).toBe(
			"Aula indisponível",
		);
	});
});
