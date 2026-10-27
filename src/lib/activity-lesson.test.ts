import { HISTORY, PHILOSOPHY } from "@/test-support/lesson-fixtures";

import {
	activityLessonText,
	activityTypeLabel,
	linkedLessonIds,
} from "./activity-lesson";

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

describe("linkedLessonIds", () => {
	it("lists each linked lesson once, in order, leaving the standalone activities out", () => {
		expect(
			linkedLessonIds([
				{ lesson: HISTORY.id },
				{ lesson: null },
				{ lesson: PHILOSOPHY.id },
				{ lesson: HISTORY.id },
			]),
		).toEqual([HISTORY.id, PHILOSOPHY.id]);
	});

	it("is empty without linked lessons", () => {
		expect(linkedLessonIds([])).toEqual([]);
		expect(linkedLessonIds([{ lesson: null }])).toEqual([]);
	});
});
