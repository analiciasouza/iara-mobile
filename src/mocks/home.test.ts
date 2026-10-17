import {
	EXERCISES,
	PARENTS_MEETING,
	READING,
} from "@/test-support/activity-fixtures";
import {
	CANCELED_BIOLOGY,
	HISTORY,
	instantAt,
	localDay,
	PHILOSOPHY,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";

import { mockedDailyActivityCounts } from "./home";

const TODAY = localDay(0);

describe("mockedDailyActivityCounts", () => {
	it("counts the plans created today, today's lessons not canceled and today's activities", () => {
		const counts = mockedDailyActivityCounts(
			{
				plans: [
					{ ...COLD_WAR, created_at: instantAt(0, 8) },
					{ ...ETHICS, created_at: instantAt(-1, 23, 59) },
				],
				todayLessons: [PHILOSOPHY, HISTORY, CANCELED_BIOLOGY],
				activities: [READING, EXERCISES, PARENTS_MEETING],
			},
			TODAY,
		);

		expect(counts).toEqual({ plans: 1, lessons: 2, activities: 2 });
	});

	it("counts by the local day, from midnight to the last minute", () => {
		const counts = mockedDailyActivityCounts(
			{
				plans: [
					{ ...COLD_WAR, created_at: instantAt(0, 0) },
					{ ...ETHICS, created_at: instantAt(0, 23, 59) },
					{ ...ETHICS, created_at: instantAt(1, 0) },
				],
				todayLessons: [],
				activities: [{ ...READING, starts_at: instantAt(1, 0) }],
			},
			TODAY,
		);

		expect(counts).toEqual({ plans: 2, lessons: 0, activities: 0 });
	});

	it("returns zero for every counter when there is nothing", () => {
		expect(
			mockedDailyActivityCounts(
				{ plans: [], todayLessons: [], activities: [] },
				TODAY,
			),
		).toEqual({ plans: 0, lessons: 0, activities: 0 });
	});
});
