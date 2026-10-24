import {
	CANCELED_BIOLOGY,
	HISTORY,
	PHILOSOPHY,
	SOCIOLOGY,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";

import {
	mockedLessonTitle,
	mockedLessonTopic,
	mockedScheduledLessonCount,
} from "./lessons";

describe("mocked lessons", () => {
	describe("mockedLessonTopic", () => {
		it("is the title of the linked lesson plan", () => {
			expect(mockedLessonTopic(PHILOSOPHY, [COLD_WAR, ETHICS])).toBe(
				ETHICS.title,
			);
		});

		it("is nothing for a lesson without a plan", () => {
			expect(mockedLessonTopic(HISTORY, [COLD_WAR, ETHICS])).toBeNull();
		});

		it("is nothing when the linked plan is not among the loaded ones", () => {
			expect(mockedLessonTopic(PHILOSOPHY, [COLD_WAR])).toBeNull();
			expect(mockedLessonTopic(PHILOSOPHY, [])).toBeNull();
		});
	});

	describe("mockedScheduledLessonCount", () => {
		it("counts the lessons that are still scheduled, leaving the canceled ones out", () => {
			expect(
				mockedScheduledLessonCount([
					PHILOSOPHY,
					CANCELED_BIOLOGY,
					SOCIOLOGY,
					HISTORY,
				]),
			).toBe(3);
		});

		it("is zero when there is no lesson or every lesson was canceled", () => {
			expect(mockedScheduledLessonCount([])).toBe(0);
			expect(mockedScheduledLessonCount([CANCELED_BIOLOGY])).toBe(0);
		});
	});

	describe("mockedLessonTitle", () => {
		it("repeats the name of the subject", () => {
			expect(mockedLessonTitle("Sociologia")).toBe("Sociologia");
		});

		it("drops the spaces around the name", () => {
			expect(mockedLessonTitle("  Filosofia ")).toBe("Filosofia");
		});
	});
});
