import { apiRequest } from "@/api/client";
import { localShortDate, shortTime, toLocal, toUtcWindow } from "@/lib/dates";

import { FAKE_API_BASE_URL, type FakeApi, installFakeApi } from "./fake-api";
import {
	CANCELED_BIOLOGY,
	dayWindow,
	freezeDateAt,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonListRequests,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	localDay,
	NOW,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
	weekWindow,
} from "./lesson-fixtures";

const WINDOW = {
	startsAfter: "2026-09-14T03:00:00.000Z",
	startsBefore: "2026-09-15T02:59:59.999Z",
};

function lessonsIn(window: { startsAfter: string; startsBefore: string }) {
	return apiRequest("get", "/schedule/lessons/", {
		query: {
			page: 1,
			starts_after: window.startsAfter,
			starts_before: window.startsBefore,
		},
	});
}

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
		expect(lessonsPagePath(WINDOW)).toBe(
			"/schedule/lessons/?page=1&starts_after=2026-09-14T03%3A00%3A00.000Z&starts_before=2026-09-15T02%3A59%3A59.999Z",
		);
		expect(lessonsPagePath(WINDOW, 2)).toMatch(
			/^\/schedule\/lessons\/\?page=2&/,
		);
		expect(lessonPath(PHILOSOPHY.id)).toBe(
			`/schedule/lessons/${PHILOSOPHY.id}/`,
		);
	});

	it("builds the window of a whole local day", () => {
		expect(dayWindow()).toEqual(toUtcWindow(localDay(), localDay()));
		expect(dayWindow(1)).toEqual(toUtcWindow(localDay(1), localDay(1)));
	});

	it("builds the window of a whole week, from Monday to Sunday", () => {
		expect(weekWindow()).toEqual(toUtcWindow(localDay(), localDay(6)));
		expect(weekWindow(-1)).toEqual(toUtcWindow(localDay(-7), localDay(-1)));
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

	it("serves the default lessons of the window in a single page, by start, and each one by id", async () => {
		serveLessons(api);

		const today = await lessonsIn(dayWindow());
		const twoDays = await lessonsIn(toUtcWindow(localDay(), localDay(1)));
		const lesson = await apiRequest("get", "/schedule/lessons/{id}/", {
			pathParams: { id: SOCIOLOGY.id },
		});

		expect(today.results).toEqual([PHILOSOPHY, HISTORY, CANCELED_BIOLOGY]);
		expect(twoDays.results).toEqual([
			PHILOSOPHY,
			HISTORY,
			CANCELED_BIOLOGY,
			SOCIOLOGY,
		]);
		expect(lesson).toEqual(SOCIOLOGY);
	});

	it("serves the given lessons, with both limits of the window included", async () => {
		serveLessons(api, [HISTORY, SOCIOLOGY]);

		const page = await lessonsIn({
			startsAfter: HISTORY.starts_at,
			startsBefore: HISTORY.starts_at,
		});

		expect(page.results).toEqual([HISTORY]);
	});

	it("refuses the list without the window, as the backend does", async () => {
		serveLessons(api);

		const response = await fetch(
			`${FAKE_API_BASE_URL}/schedule/lessons/?page=1`,
		);

		expect(response.status).toBe(400);
	});

	it("tells the window of each list request", async () => {
		serveLessons(api);

		await lessonsIn(dayWindow());
		await lessonsIn(dayWindow(1));

		expect(lessonListRequests(api)).toHaveLength(2);
		expect(requestedLessonWindows(api)).toEqual([dayWindow(), dayWindow(1)]);
	});
});
