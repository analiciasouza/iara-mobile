import { apiRequest } from "@/api/client";

import { type FakeApi, installFakeApi } from "./fake-api";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	COLD_WAR_AWAITING_FEEDBACK,
	COLD_WAR_GENERATION,
	ETHICS,
	lessonPlanPath,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
} from "./lesson-plan-fixtures";

describe("lesson plan fixtures", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	it("builds the paths the app requests", () => {
		expect(lessonPlansPagePath()).toBe("/lesson-plans/?page=1");
		expect(lessonPlansPagePath(3)).toBe("/lesson-plans/?page=3");
		expect(lessonPlanPath(COLD_WAR.id)).toBe(`/lesson-plans/${COLD_WAR.id}/`);
	});

	it("has one plan for each status of the API", () => {
		expect(
			[COLD_WAR, ETHICS, VARGAS_ERA, BRAZIL_EMPIRE].map(({ status }) => status),
		).toEqual(["COMPLETED", "PROCESSING", "FAILED", "PENDING"]);
	});

	it("has the completed plan approved, and a copy of it awaiting feedback", () => {
		expect(COLD_WAR.approved_generation).toBe(COLD_WAR_GENERATION.id);
		expect(COLD_WAR_AWAITING_FEEDBACK).toMatchObject({
			id: COLD_WAR.id,
			status: "COMPLETED",
			approved_generation: null,
			current_generation: { id: COLD_WAR_GENERATION.id, feedback: "" },
		});
	});

	it("builds a last page that counts its own plans", () => {
		expect(lessonPlansPage([COLD_WAR, ETHICS])).toEqual({
			count: 2,
			next: null,
			previous: null,
			results: [COLD_WAR, ETHICS],
		});
	});

	it("builds a page that points to the next one, with the total of the backend", () => {
		const page = lessonPlansPage([COLD_WAR], { count: 12, nextPage: 2 });

		expect(page.count).toBe(12);
		expect(page.next).toBe(
			"http://192.168.0.10:8000/api/v1/lesson-plans/?page=2",
		);
	});

	it("serves the default plans in a single page", async () => {
		serveLessonPlans(api);

		const page = await apiRequest("get", "/lesson-plans/", {
			query: { page: 1 },
		});

		expect(page).toEqual(lessonPlansPage([COLD_WAR, ETHICS, VARGAS_ERA]));
	});

	it("serves the given plans", async () => {
		serveLessonPlans(api, [BRAZIL_EMPIRE]);

		const page = await apiRequest("get", "/lesson-plans/", {
			query: { page: 1 },
		});

		expect(page.results).toEqual([BRAZIL_EMPIRE]);
	});
});
