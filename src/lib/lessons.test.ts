import {
	CANCELED_BIOLOGY,
	HISTORY,
	PHILOSOPHY,
	SOCIOLOGY,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";

import {
	classGroupAndRoom,
	lessonTopic,
	scheduledLessonCount,
} from "./lessons";

describe("classGroupAndRoom", () => {
	it("joins the class and the room, as the design shows them", () => {
		expect(
			classGroupAndRoom({ class_group: "3º Médio B", location: "Sala 14" }),
		).toBe("3º Médio B • Sala 14");
	});

	it("shows only the class when the lesson has no room", () => {
		expect(classGroupAndRoom({ class_group: "3º Médio B", location: "" })).toBe(
			"3º Médio B",
		);
	});

	it("shows only the room when the lesson has no class, as an older lesson that kept the class there", () => {
		expect(
			classGroupAndRoom({ class_group: "", location: "2º Médio A • Sala 3" }),
		).toBe("2º Médio A • Sala 3");
	});

	it("is empty when the lesson has neither", () => {
		expect(classGroupAndRoom({ class_group: "", location: "" })).toBe("");
	});
});

describe("lessonTopic", () => {
	it("is the title of the linked lesson plan", () => {
		expect(lessonTopic(PHILOSOPHY, [COLD_WAR, ETHICS])).toBe(ETHICS.title);
	});

	it("is nothing for a lesson without a plan", () => {
		expect(lessonTopic(HISTORY, [COLD_WAR, ETHICS])).toBeNull();
	});

	it("is nothing when the linked plan is not among the loaded ones", () => {
		expect(lessonTopic(PHILOSOPHY, [COLD_WAR])).toBeNull();
		expect(lessonTopic(PHILOSOPHY, [])).toBeNull();
	});
});

describe("scheduledLessonCount", () => {
	it("counts the lessons that are still scheduled, leaving the canceled ones out", () => {
		expect(
			scheduledLessonCount([PHILOSOPHY, CANCELED_BIOLOGY, SOCIOLOGY, HISTORY]),
		).toBe(3);
	});

	it("is zero when there is no lesson or every lesson was canceled", () => {
		expect(scheduledLessonCount([])).toBe(0);
		expect(scheduledLessonCount([CANCELED_BIOLOGY])).toBe(0);
	});
});
