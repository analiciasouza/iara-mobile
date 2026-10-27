import { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "./query-keys";

const WEEK = {
	startsAfter: "2026-10-04T03:00:00.000Z",
	startsBefore: "2026-10-11T02:59:59.999Z",
};
const NEXT_WEEK = {
	startsAfter: "2026-10-11T03:00:00.000Z",
	startsBefore: "2026-10-18T02:59:59.999Z",
};
const LESSON_PLAN_ID = "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11";
const OTHER_LESSON_PLAN_ID = "7d3c2f7b-8a55-4c1e-b0a4-91a2f3f1c2aa";
const LESSON_ID = "ee000000-0000-4000-8000-000000000001";
const OTHER_LESSON_ID = "ee000000-0000-4000-8000-000000000002";
const ACTIVITY_ID = "aa000000-0000-4000-8000-000000000001";
const OTHER_ACTIVITY_ID = "aa000000-0000-4000-8000-000000000002";
const WELLBEING_MODULE_ID = "3f1d6f0e-2f62-4f0b-9a0e-5f1f4f0c9b21";
const WELLBEING_CATEGORY_ID = "c1a1f6de-0000-4000-8000-000000000002";

function isInvalidated(queryClient: QueryClient, queryKey: readonly unknown[]) {
	return queryClient.getQueryState(queryKey)?.isInvalidated;
}

describe("queryKeys", () => {
	it("includes the date window in the lessons key, under the windows prefix", () => {
		expect(queryKeys.lessonWindows).toEqual(["lessons", "window"]);
		expect(queryKeys.lessonsInWindow(WEEK)).toEqual([
			...queryKeys.lessonWindows,
			WEEK.startsAfter,
			WEEK.startsBefore,
		]);
	});

	it("gives different weeks different lessons keys", () => {
		expect(queryKeys.lessonsInWindow(WEEK)).not.toEqual(
			queryKeys.lessonsInWindow(NEXT_WEEK),
		);
	});

	it("includes the id in the lesson key", () => {
		expect(queryKeys.lesson(LESSON_ID)).toEqual([
			"lessons",
			"detail",
			LESSON_ID,
		]);
		expect(queryKeys.lesson(LESSON_ID)).not.toEqual(
			queryKeys.lesson(OTHER_LESSON_ID),
		);
	});

	it("keeps the windows and the detail of lessons under the lessons prefix", () => {
		const [lessonsPrefix] = queryKeys.lessonsAll;

		expect(queryKeys.lessonsAll).toEqual(["lessons"]);
		expect(queryKeys.lessonWindows[0]).toBe(lessonsPrefix);
		expect(queryKeys.lessonsInWindow(WEEK)[0]).toBe(lessonsPrefix);
		expect(queryKeys.lesson(LESSON_ID)[0]).toBe(lessonsPrefix);
	});

	it("keeps the list and every detail of activities under the activities prefix", () => {
		expect(queryKeys.activitiesAll).toEqual(["activities"]);
		expect(queryKeys.activityLists).toEqual(["activities", "list"]);
		expect(queryKeys.activitiesList("all")).toEqual([
			"activities",
			"list",
			"all",
		]);
		expect(queryKeys.activity(ACTIVITY_ID)).toEqual([
			"activities",
			"detail",
			ACTIVITY_ID,
		]);
		expect(queryKeys.activity(ACTIVITY_ID)).not.toEqual(
			queryKeys.activity(OTHER_ACTIVITY_ID),
		);
	});

	it("keeps the complete list of plans under the lesson plans key", () => {
		expect(queryKeys.lessonPlansAll).toEqual(["lesson-plans", "all"]);
	});

	it("includes the id in the lesson plan key", () => {
		expect(queryKeys.lessonPlan(LESSON_PLAN_ID)).toEqual([
			"lesson-plans",
			LESSON_PLAN_ID,
		]);
	});

	it("keeps the paginated list and the detail under the lesson plans key", () => {
		const [listPrefix] = queryKeys.lessonPlans;

		expect(queryKeys.lessonPlansList[0]).toBe(listPrefix);
		expect(queryKeys.lessonPlan(LESSON_PLAN_ID)[0]).toBe(listPrefix);
		expect(queryKeys.lessonPlansList).toEqual(["lesson-plans", "list"]);
	});

	it("uses the list key itself for the list without search and without subject", () => {
		expect(queryKeys.lessonPlansListWith({})).toEqual(
			queryKeys.lessonPlansList,
		);
		expect(queryKeys.lessonPlansListWith({ search: "", subject: "" })).toEqual(
			queryKeys.lessonPlansList,
		);
	});

	it("includes the search and the subject in the filtered list key, under the list key", () => {
		const searchKey = queryKeys.lessonPlansListWith({ search: "guerra" });
		const subjectKey = queryKeys.lessonPlansListWith({ subject: "História" });
		const bothKey = queryKeys.lessonPlansListWith({
			search: "guerra",
			subject: "História",
		});

		expect(searchKey).toEqual(["lesson-plans", "list", "guerra", null]);
		expect(subjectKey).toEqual(["lesson-plans", "list", null, "História"]);
		expect(bothKey).toEqual(["lesson-plans", "list", "guerra", "História"]);
		expect(
			new Set(
				[searchKey, subjectKey, bothKey].map((key) => JSON.stringify(key)),
			).size,
		).toBe(3);
	});

	it("includes the id in the wellbeing module key, under the modules prefix", () => {
		expect(queryKeys.wellbeingModule(WELLBEING_MODULE_ID)).toEqual([
			...queryKeys.wellbeingModules,
			"detail",
			WELLBEING_MODULE_ID,
		]);
	});

	it("includes the category in the wellbeing modules list key, under the lists prefix", () => {
		expect(queryKeys.wellbeingModuleLists).toEqual([
			...queryKeys.wellbeingModules,
			"list",
		]);
		expect(queryKeys.wellbeingModulesList(null)).toEqual([
			...queryKeys.wellbeingModuleLists,
			null,
		]);
		expect(queryKeys.wellbeingModulesList(WELLBEING_CATEGORY_ID)).toEqual([
			...queryKeys.wellbeingModuleLists,
			WELLBEING_CATEGORY_ID,
		]);
	});

	it("includes the date window in the daily summary key, under the summaries prefix", () => {
		expect(queryKeys.dailySummaries).toEqual(["reports", "daily-summary"]);
		expect(queryKeys.dailySummary(WEEK)).toEqual([
			...queryKeys.dailySummaries,
			WEEK.startsAfter,
			WEEK.startsBefore,
		]);
		expect(queryKeys.dailySummary(WEEK)).not.toEqual(
			queryKeys.dailySummary(NEXT_WEEK),
		);
	});

	it("keeps the list keys stable", () => {
		expect(queryKeys.notifications).toEqual(["notifications"]);
		expect(queryKeys.me).toEqual(["me"]);
		expect(queryKeys.lessonPlans).toEqual(["lesson-plans"]);
		expect(queryKeys.wellbeingModules).toEqual(["wellbeing", "modules"]);
		expect(queryKeys.wellbeingCategories).toEqual(["wellbeing", "categories"]);
	});

	it("gives every resource a key of its own", () => {
		const keys = [
			queryKeys.me,
			queryKeys.lessonsAll,
			queryKeys.lessonWindows,
			queryKeys.lessonsInWindow(WEEK),
			queryKeys.lesson(LESSON_ID),
			queryKeys.activitiesAll,
			queryKeys.activitiesList("all"),
			queryKeys.activitiesList("with-lesson"),
			queryKeys.activitiesList("standalone"),
			queryKeys.activity(ACTIVITY_ID),
			queryKeys.lessonPlans,
			queryKeys.lessonPlansList,
			queryKeys.lessonPlansAll,
			queryKeys.lessonPlan(LESSON_PLAN_ID),
			queryKeys.wellbeingModules,
			queryKeys.wellbeingModuleLists,
			queryKeys.wellbeingModulesList(null),
			queryKeys.wellbeingModulesList(WELLBEING_CATEGORY_ID),
			queryKeys.wellbeingModule(WELLBEING_MODULE_ID),
			queryKeys.wellbeingCategories,
			queryKeys.dailySummaries,
			queryKeys.dailySummary(WEEK),
			queryKeys.notifications,
		].map((key) => JSON.stringify(key));

		expect(new Set(keys).size).toBe(keys.length);
	});

	it("invalidates every lesson plan detail together with the list, and nothing else", async () => {
		const queryClient = new QueryClient();
		const lessonsKey = queryKeys.lessonsInWindow(WEEK);
		const filteredListKey = queryKeys.lessonPlansListWith({ search: "guerra" });
		const cachedKeys = [
			queryKeys.lessonPlans,
			queryKeys.lessonPlansList,
			filteredListKey,
			queryKeys.lessonPlansAll,
			queryKeys.lessonPlan(LESSON_PLAN_ID),
			queryKeys.lessonPlan(OTHER_LESSON_PLAN_ID),
			lessonsKey,
			queryKeys.wellbeingModules,
		];
		for (const key of cachedKeys) {
			queryClient.setQueryData(key, {});
		}

		await queryClient.invalidateQueries({ queryKey: queryKeys.lessonPlans });

		expect(isInvalidated(queryClient, queryKeys.lessonPlans)).toBe(true);
		expect(isInvalidated(queryClient, queryKeys.lessonPlansList)).toBe(true);
		expect(isInvalidated(queryClient, filteredListKey)).toBe(true);
		expect(isInvalidated(queryClient, queryKeys.lessonPlansAll)).toBe(true);
		expect(
			isInvalidated(queryClient, queryKeys.lessonPlan(LESSON_PLAN_ID)),
		).toBe(true);
		expect(
			isInvalidated(queryClient, queryKeys.lessonPlan(OTHER_LESSON_PLAN_ID)),
		).toBe(true);
		expect(isInvalidated(queryClient, lessonsKey)).toBe(false);
		expect(isInvalidated(queryClient, queryKeys.wellbeingModules)).toBe(false);
		queryClient.clear();
	});

	it("invalidates every window and every detail of lessons together, and nothing else", async () => {
		const queryClient = new QueryClient();
		const lessonKeys = [
			queryKeys.lessonsInWindow(WEEK),
			queryKeys.lessonsInWindow(NEXT_WEEK),
			queryKeys.lesson(LESSON_ID),
			queryKeys.lesson(OTHER_LESSON_ID),
		];
		const otherKeys = [
			queryKeys.lessonPlans,
			queryKeys.lessonPlansAll,
			queryKeys.wellbeingModules,
		];
		for (const key of [...lessonKeys, ...otherKeys]) {
			queryClient.setQueryData(key, {});
		}

		await queryClient.invalidateQueries({ queryKey: queryKeys.lessonsAll });

		for (const key of lessonKeys) {
			expect(isInvalidated(queryClient, key)).toBe(true);
		}
		for (const key of otherKeys) {
			expect(isInvalidated(queryClient, key)).toBe(false);
		}
		queryClient.clear();
	});

	it("invalidates the list and every detail of activities together, and nothing else", async () => {
		const queryClient = new QueryClient();
		const activityKeys = [
			queryKeys.activitiesList("all"),
			queryKeys.activity(ACTIVITY_ID),
			queryKeys.activity(OTHER_ACTIVITY_ID),
		];
		const otherKeys = [
			queryKeys.lessonsInWindow(WEEK),
			queryKeys.lesson(LESSON_ID),
			queryKeys.lessonPlansAll,
		];
		for (const key of [...activityKeys, ...otherKeys]) {
			queryClient.setQueryData(key, {});
		}

		await queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll });

		for (const key of activityKeys) {
			expect(isInvalidated(queryClient, key)).toBe(true);
		}
		for (const key of otherKeys) {
			expect(isInvalidated(queryClient, key)).toBe(false);
		}
		queryClient.clear();
	});

	it("invalidates the list of every filter of activities, and not the details", async () => {
		const queryClient = new QueryClient();
		const listKeys = [
			queryKeys.activitiesList("all"),
			queryKeys.activitiesList("with-lesson"),
			queryKeys.activitiesList("standalone"),
		];
		const detailKey = queryKeys.activity(ACTIVITY_ID);
		for (const key of [...listKeys, detailKey]) {
			queryClient.setQueryData(key, {});
		}

		await queryClient.invalidateQueries({ queryKey: queryKeys.activityLists });

		for (const key of listKeys) {
			expect(isInvalidated(queryClient, key)).toBe(true);
		}
		expect(isInvalidated(queryClient, detailKey)).toBe(false);
		queryClient.clear();
	});
});
