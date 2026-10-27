import { apiRequest } from "@/api/client";
import { localShortDate, shortTime, toLocal } from "@/lib/dates";

import {
	ACTIVITIES_PATH,
	activitiesPage,
	activitiesPagePath,
	activityPath,
	EXERCISES,
	filteredActivitiesPagePath,
	PARENTS_MEETING,
	READING,
	serveActivities,
} from "./activity-fixtures";
import { type FakeApi, installFakeApi } from "./fake-api";
import { HISTORY, PHILOSOPHY } from "./lesson-fixtures";

describe("activity fixtures", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	it("builds the paths the app requests", () => {
		expect(ACTIVITIES_PATH).toBe("/schedule/activities/");
		expect(activitiesPagePath()).toBe("/schedule/activities/?page=1");
		expect(activitiesPagePath(2)).toBe("/schedule/activities/?page=2");
		expect(filteredActivitiesPagePath(true)).toBe(
			"/schedule/activities/?page=1&has_lesson=true",
		);
		expect(filteredActivitiesPagePath(false, 2)).toBe(
			"/schedule/activities/?page=2&has_lesson=false",
		);
		expect(activityPath(READING.id)).toBe(
			`/schedule/activities/${READING.id}/`,
		);
	});

	it("has activities with a lesson, done and not done, and a standalone one", () => {
		expect(READING.lesson).toBe(HISTORY.id);
		expect(READING.is_done).toBe(false);
		expect(EXERCISES.lesson).toBe(PHILOSOPHY.id);
		expect(EXERCISES.is_done).toBe(true);
		expect(PARENTS_MEETING.lesson).toBeNull();
		expect(shortTime(READING.starts_at)).toBe("10:00");
		expect(localShortDate(toLocal(PARENTS_MEETING.starts_at))).toBe(
			"15/09/2026",
		);
	});

	it("builds a last page and a page that points to the next one", () => {
		expect(activitiesPage([READING])).toEqual({
			count: 1,
			next: null,
			previous: null,
			results: [READING],
		});
		expect(activitiesPage([READING], { nextPage: 2 }).next).toBe(
			"http://192.168.0.10:8000/api/v1/schedule/activities/?page=2",
		);
	});

	it("serves the list and the detail of every activity, all three by default", async () => {
		serveActivities(api);

		await expect(
			apiRequest("get", "/schedule/activities/", { query: { page: 1 } }),
		).resolves.toMatchObject({
			results: [READING, EXERCISES, PARENTS_MEETING],
		});
		await expect(
			apiRequest("get", "/schedule/activities/{id}/", {
				pathParams: { id: PARENTS_MEETING.id },
			}),
		).resolves.toEqual(PARENTS_MEETING);
	});

	it("serves only the given activities", async () => {
		serveActivities(api, [EXERCISES]);

		await expect(
			apiRequest("get", "/schedule/activities/", { query: { page: 1 } }),
		).resolves.toMatchObject({ count: 1, results: [EXERCISES] });
	});

	it("serves each filter with only its activities", async () => {
		serveActivities(api);

		await expect(
			apiRequest("get", "/schedule/activities/", {
				query: { page: 1, has_lesson: true },
			}),
		).resolves.toMatchObject({ results: [READING, EXERCISES] });
		await expect(
			apiRequest("get", "/schedule/activities/", {
				query: { page: 1, has_lesson: false },
			}),
		).resolves.toMatchObject({ results: [PARENTS_MEETING] });
	});
});
