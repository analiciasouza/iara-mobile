import type { LessonPlanStatus } from "@/api/lesson-plans";

import { lessonPlanProgressPercent } from "./lesson-plan-progress";

describe("lessonPlanProgressPercent", () => {
	it.each<[LessonPlanStatus, number | null]>([
		["COMPLETED", 100],
		["PENDING", 40],
		["PROCESSING", 40],
		["FAILED", null],
	])("gives %s the progress percent %s", (status, percent) => {
		expect(lessonPlanProgressPercent(status)).toBe(percent);
	});
});
