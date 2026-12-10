import { toUtcWindow } from "@/lib/dates";
import {
	CANCELED_BIOLOGY,
	HISTORY,
	instantAt,
	localDay,
	PHILOSOPHY,
	SOCIOLOGY,
} from "@/test-support/lesson-fixtures";

import {
	findLesson,
	lessonOptions,
	lessonOptionsWindow,
	lessonSummary,
	withChosenLesson,
} from "./lesson-options";

describe("lessonSummary", () => {
	it("joins the subject and the class", () => {
		expect(lessonSummary(HISTORY)).toBe("História – 2º Médio A • Sala 3");
	});

	it("shows only the subject when the lesson has no class", () => {
		expect(
			lessonSummary({ subject: "Arte", class_group: "", location: "" }),
		).toBe("Arte");
	});
});

describe("lessonOptions", () => {
	it("names each lesson by subject, class, day and local time, in the order given", () => {
		expect(lessonOptions([SOCIOLOGY, HISTORY])).toEqual([
			{
				label: "Sociologia – 3º Médio B • Sala 14, 15/09/2026, 07:30",
				value: SOCIOLOGY.id,
			},
			{
				label: "História – 2º Médio A • Sala 3, 14/09/2026, 10:00",
				value: HISTORY.id,
			},
		]);
	});

	it("keeps a canceled lesson, marked as canceled in the text", () => {
		expect(lessonOptions([CANCELED_BIOLOGY])).toEqual([
			{
				label:
					"Biologia – 1º Médio C • Laboratório, 14/09/2026, 13:00 (Cancelada)",
				value: CANCELED_BIOLOGY.id,
			},
		]);
	});

	it("gives no option when there is no lesson", () => {
		expect(lessonOptions([])).toEqual([]);
	});
});

describe("findLesson", () => {
	it("finds the lesson by id", () => {
		expect(findLesson([PHILOSOPHY, HISTORY], HISTORY.id)).toBe(HISTORY);
	});

	it("gives null without a link or when the lesson is not loaded", () => {
		expect(findLesson([PHILOSOPHY], null)).toBeNull();
		expect(findLesson([PHILOSOPHY], HISTORY.id)).toBeNull();
	});
});

describe("lessonOptionsWindow", () => {
	it("goes from the start of the day 30 days before to the end of the day 60 days after", () => {
		const activityDayAtNoon = new Date(2026, 8, 14, 12, 0);

		expect(lessonOptionsWindow(activityDayAtNoon)).toEqual(
			toUtcWindow(localDay(-30), localDay(60)),
		);
	});
});

describe("withChosenLesson", () => {
	const LONG_AGO = {
		...HISTORY,
		id: "ee000000-0000-4000-8000-000000000099",
		starts_at: instantAt(-90, 8),
	};

	it("adds the chosen lesson missing from the window, in start order", () => {
		expect(withChosenLesson([PHILOSOPHY, SOCIOLOGY], LONG_AGO)).toEqual([
			LONG_AGO,
			PHILOSOPHY,
			SOCIOLOGY,
		]);
		expect(withChosenLesson([PHILOSOPHY], SOCIOLOGY)).toEqual([
			PHILOSOPHY,
			SOCIOLOGY,
		]);
	});

	it("keeps the lessons as they are when the chosen one is already there or there is none", () => {
		const lessons = [SOCIOLOGY, PHILOSOPHY];

		expect(withChosenLesson(lessons, PHILOSOPHY)).toEqual(lessons);
		expect(withChosenLesson(lessons, null)).toEqual(lessons);
		expect(withChosenLesson(lessons, null)).not.toBe(lessons);
	});
});
