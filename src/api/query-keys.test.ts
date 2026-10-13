import { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "./query-keys";

const WEEK_START = "2026-10-04T03:00:00.000Z";
const WEEK_END = "2026-10-11T02:59:59.999Z";
const NEXT_WEEK_START = "2026-10-11T03:00:00.000Z";
const NEXT_WEEK_END = "2026-10-18T02:59:59.999Z";
const LESSON_PLAN_ID = "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11";
const OTHER_LESSON_PLAN_ID = "7d3c2f7b-8a55-4c1e-b0a4-91a2f3f1c2aa";
const WELLBEING_MODULE_ID = "3f1d6f0e-2f62-4f0b-9a0e-5f1f4f0c9b21";

function isInvalidated(queryClient: QueryClient, queryKey: readonly unknown[]) {
	return queryClient.getQueryState(queryKey)?.isInvalidated;
}

describe("queryKeys", () => {
	it("includes the date window in the lessons key", () => {
		expect(queryKeys.lessons(WEEK_START, WEEK_END)).toEqual([
			"lessons",
			WEEK_START,
			WEEK_END,
		]);
	});

	it("gives different weeks different lessons keys", () => {
		expect(queryKeys.lessons(WEEK_START, WEEK_END)).not.toEqual(
			queryKeys.lessons(NEXT_WEEK_START, NEXT_WEEK_END),
		);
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

	it("includes the id in the wellbeing module key, under the list key", () => {
		expect(queryKeys.wellbeingModule(WELLBEING_MODULE_ID)).toEqual([
			...queryKeys.wellbeingModules,
			WELLBEING_MODULE_ID,
		]);
	});

	it("keeps the list keys stable", () => {
		expect(queryKeys.me).toEqual(["me"]);
		expect(queryKeys.lessonPlans).toEqual(["lesson-plans"]);
		expect(queryKeys.wellbeingModules).toEqual(["wellbeing", "modules"]);
		expect(queryKeys.wellbeingCategories).toEqual(["wellbeing", "categories"]);
	});

	it("gives every resource a key of its own", () => {
		const keys = [
			queryKeys.me,
			queryKeys.lessons(WEEK_START, WEEK_END),
			queryKeys.lessonPlans,
			queryKeys.lessonPlansList,
			queryKeys.lessonPlan(LESSON_PLAN_ID),
			queryKeys.wellbeingModules,
			queryKeys.wellbeingModule(WELLBEING_MODULE_ID),
			queryKeys.wellbeingCategories,
		].map((key) => JSON.stringify(key));

		expect(new Set(keys).size).toBe(keys.length);
	});

	it("invalidates every lesson plan detail together with the list, and nothing else", async () => {
		const queryClient = new QueryClient();
		const lessonsKey = queryKeys.lessons(WEEK_START, WEEK_END);
		const cachedKeys = [
			queryKeys.lessonPlans,
			queryKeys.lessonPlansList,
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
});
