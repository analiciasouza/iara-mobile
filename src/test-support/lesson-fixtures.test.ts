import { apiRequest } from "@/api/client";
import { localShortDate, shortTime, toLocal } from "@/lib/dates";

import { type FakeApi, installFakeApi } from "./fake-api";
import {
	CANCELED_BIOLOGY,
	freezeDateAt,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	localDay,
	NOW,
	PHILOSOPHY,
	SOCIOLOGY,
	serveLessons,
} from "./lesson-fixtures";

describe("lesson fixtures", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("builds the paths the app requests", () => {
		expect(LESSONS_PATH).toBe("/schedule/lessons/");
		expect(lessonsPagePath()).toBe("/schedule/lessons/?page=1");
		expect(lessonsPagePath(2)).toBe("/schedule/lessons/?page=2");
		expect(lessonPath(PHILOSOPHY.id)).toBe(
			`/schedule/lessons/${PHILOSOPHY.id}/`,
		);
	});

	it("builds instants that read as the given wall clock in the time zone of the machine", () => {
		const instant = instantAt(1, 7, 30);

		expect(localShortDate(toLocal(instant))).toBe("15/09/2026");
		expect(shortTime(instant)).toBe("07:30");
		expect(shortTime(instantAt(0, 13))).toBe("13:00");
	});

	it("counts the local days from the day of NOW", () => {
		expect(localShortDate(localDay())).toBe("14/09/2026");
		expect(localShortDate(localDay(1))).toBe("15/09/2026");
		expect(localShortDate(localDay(-14))).toBe("31/08/2026");
	});

	it("has lessons today and tomorrow, with and without plan, and a canceled one", () => {
		expect(localShortDate(toLocal(PHILOSOPHY.starts_at))).toBe("14/09/2026");
		expect(localShortDate(toLocal(SOCIOLOGY.starts_at))).toBe("15/09/2026");
		expect(PHILOSOPHY.lesson_plan).not.toBeNull();
		expect(HISTORY.lesson_plan).toBeNull();
		expect(HISTORY.is_canceled).toBe(false);
		expect(CANCELED_BIOLOGY.is_canceled).toBe(true);
	});

	it("stops the date without stopping the timers", async () => {
		freezeDateAt();

		const waited = await new Promise<string>((resolve) => {
			setTimeout(() => resolve("timer fired"), 5);
		});

		expect(waited).toBe("timer fired");
		expect(new Date()).toEqual(NOW);
	});

	it("stops the date at the given moment", () => {
		const moment = new Date(2026, 8, 20, 23, 59);

		freezeDateAt(moment);

		expect(new Date()).toEqual(moment);
	});

	it("builds a last page that counts its own lessons", () => {
		expect(lessonsPage([PHILOSOPHY, HISTORY])).toEqual({
			count: 2,
			next: null,
			previous: null,
			results: [PHILOSOPHY, HISTORY],
		});
	});

	it("builds a page that points to the next one", () => {
		expect(lessonsPage([PHILOSOPHY], { nextPage: 2 }).next).toBe(
			"http://192.168.0.10:8000/api/v1/schedule/lessons/?page=2",
		);
	});

	it("serves the default lessons in a single page and each one by id", async () => {
		serveLessons(api);

		const page = await apiRequest("get", "/schedule/lessons/", {
			query: { page: 1 },
		});
		const lesson = await apiRequest("get", "/schedule/lessons/{id}/", {
			pathParams: { id: SOCIOLOGY.id },
		});

		expect(page.results).toEqual([
			PHILOSOPHY,
			SOCIOLOGY,
			HISTORY,
			CANCELED_BIOLOGY,
		]);
		expect(lesson).toEqual(SOCIOLOGY);
	});

	it("serves the given lessons", async () => {
		serveLessons(api, [HISTORY]);

		const page = await apiRequest("get", "/schedule/lessons/", {
			query: { page: 1 },
		});

		expect(page.results).toEqual([HISTORY]);
	});
});
