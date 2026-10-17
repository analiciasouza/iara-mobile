import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { bindApiAuth } from "@/api/client";
import { queryKeys } from "@/api/query-keys";
import type { Lesson } from "@/api/schedule";
import { toUtcWindow, type UtcWindow } from "@/lib/dates";
import {
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	CANCELED_BIOLOGY,
	HISTORY,
	instantAt,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";

import {
	mockedLessonsInWindow,
	mockedLessonTitle,
	mockedLessonTopic,
	mockedScheduledLessonCount,
	useLessonsInWindow,
} from "./lessons";

const TODAY = toUtcWindow(localDay(), localDay());
const TOMORROW = toUtcWindow(localDay(1), localDay(1));
const YESTERDAY = toUtcWindow(localDay(-1), localDay(-1));

function lessonAt(
	id: string,
	daysFromToday: number,
	hours: number,
	minutes = 0,
): Lesson {
	return {
		...PHILOSOPHY,
		id,
		starts_at: instantAt(daysFromToday, hours, minutes),
		ends_at: instantAt(daysFromToday, hours, minutes + 1),
	};
}

function idsOf(lessons: Lesson[] | undefined) {
	return lessons?.map(({ id }) => id);
}

// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
function newQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
		},
	});
}

function providerOf(queryClient: QueryClient) {
	return function Provider({ children }: { children: ReactNode }) {
		return (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
	};
}

describe("mocked lessons", () => {
	describe("mockedLessonsInWindow", () => {
		const ALL = [CANCELED_BIOLOGY, SOCIOLOGY, HISTORY, PHILOSOPHY];

		it("keeps only the lessons that start in the window, the earliest first", () => {
			expect(idsOf(mockedLessonsInWindow(ALL, TODAY))).toEqual([
				PHILOSOPHY.id,
				HISTORY.id,
				CANCELED_BIOLOGY.id,
			]);
			expect(mockedLessonsInWindow(ALL, TOMORROW)).toEqual([SOCIOLOGY]);
		});

		it("keeps a canceled lesson in its day", () => {
			expect(mockedLessonsInWindow([CANCELED_BIOLOGY], TODAY)).toEqual([
				CANCELED_BIOLOGY,
			]);
		});

		it("returns nothing for a day without lessons, or without any lesson at all", () => {
			expect(mockedLessonsInWindow(ALL, YESTERDAY)).toEqual([]);
			expect(mockedLessonsInWindow([], TODAY)).toEqual([]);
		});

		it("splits the lessons around midnight by the local day, not by the UTC day", () => {
			const lastMinuteOfToday = lessonAt("last-minute", 0, 23, 59);
			const firstMinuteOfTomorrow = lessonAt("first-minute", 1, 0, 0);
			const firstMinuteOfToday = lessonAt("midnight", 0, 0, 0);
			const lessons = [
				firstMinuteOfTomorrow,
				lastMinuteOfToday,
				firstMinuteOfToday,
			];

			expect(idsOf(mockedLessonsInWindow(lessons, TODAY))).toEqual([
				"midnight",
				"last-minute",
			]);
			expect(idsOf(mockedLessonsInWindow(lessons, TOMORROW))).toEqual([
				"first-minute",
			]);
		});

		it("covers several days when the window does", () => {
			const twoDays = toUtcWindow(localDay(), localDay(1));

			expect(idsOf(mockedLessonsInWindow(ALL, twoDays))).toEqual([
				PHILOSOPHY.id,
				HISTORY.id,
				CANCELED_BIOLOGY.id,
				SOCIOLOGY.id,
			]);
		});

		it("does not change the given list", () => {
			const lessons = [HISTORY, PHILOSOPHY];

			mockedLessonsInWindow(lessons, TODAY);

			expect(lessons).toEqual([HISTORY, PHILOSOPHY]);
		});
	});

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

	describe("useLessonsInWindow", () => {
		let api: FakeApi;
		let unbindAuth: () => void;
		let queryClient: QueryClient;

		function useWindowUnderTest(window = TODAY) {
			const lessons = useLessonsInWindow(window);
			return {
				ids: idsOf(lessons.data),
				isSuccess: lessons.isSuccess,
				error: lessons.error,
			};
		}

		beforeEach(() => {
			api = installFakeApi();
			queryClient = newQueryClient();
			unbindAuth = bindApiAuth({
				getAccessToken: () => "access-token",
				onUnauthorized: async () => false,
			});
		});

		afterEach(async () => {
			await cleanup();
			unbindAuth();
			queryClient.clear();
		});

		it("gives the lessons of the window out of the lessons of the API", async () => {
			serveLessons(api);

			const { result } = await renderHook(() => useWindowUnderTest(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.ids).toEqual([
				PHILOSOPHY.id,
				HISTORY.id,
				CANCELED_BIOLOGY.id,
			]);
		});

		it("sends no window to the API and keeps every lesson in cache", async () => {
			serveLessons(api);

			const { result } = await renderHook(() => useWindowUnderTest(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(api.requestsTo("GET", lessonsPagePath())).toHaveLength(1);
			expect(
				queryClient.getQueryData<Lesson[]>(queryKeys.lessonsList),
			).toHaveLength(4);
		});

		it("changes the lessons with the window, without a new request", async () => {
			serveLessons(api);
			const { result, rerender } = await renderHook(
				({ window }: { window: UtcWindow }) => useWindowUnderTest(window),
				{ wrapper: providerOf(queryClient), initialProps: { window: TODAY } },
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ window: TOMORROW });

			expect(result.current.ids).toEqual([SOCIOLOGY.id]);
			expect(api.requestsTo("GET", lessonsPagePath())).toHaveLength(1);
		});

		it("exposes the error of the API", async () => {
			api.on("GET", lessonsPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useWindowUnderTest(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() =>
				expect(result.current.error).toMatchObject({ code: "FORBIDDEN" }),
			);
		});
	});
});
