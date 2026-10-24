import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { bindApiAuth } from "@/api/client";
import type { Lesson } from "@/api/schedule";
import { lessonOptions, lessonOptionsWindow } from "@/lib/lesson-options";
import {
	deferred,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	freezeDateAt,
	HISTORY,
	instantAt,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";

import { useActivityLessonOptions } from "./use-activity-lesson-options";

// Aula muito antes de hoje: fora da janela de qualquer atividade dos testes.
const LONG_AGO: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-000000000099",
	subject: "Arte",
	starts_at: instantAt(-120, 8),
	ends_at: instantAt(-120, 9),
};

type HookProps = {
	activityDay: Date | null;
	chosenLessonId: string | null;
	enabled?: boolean;
};

// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
function newQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
		},
	});
}

describe("useActivityLessonOptions", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	function renderOptions(initialProps: HookProps) {
		return renderHook((props: HookProps) => useActivityLessonOptions(props), {
			initialProps,
			wrapper: ({ children }: { children: ReactNode }) => (
				<QueryClientProvider client={queryClient}>
					{children}
				</QueryClientProvider>
			),
		});
	}

	beforeEach(() => {
		freezeDateAt();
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
		jest.useRealTimers();
	});

	it("offers the lessons of the window around today while no day is chosen", async () => {
		serveLessons(api, [PHILOSOPHY, SOCIOLOGY, LONG_AGO]);

		const { result } = await renderOptions({
			activityDay: null,
			chosenLessonId: null,
		});

		await waitFor(() =>
			expect(result.current.options).toEqual(
				lessonOptions([PHILOSOPHY, SOCIOLOGY]),
			),
		);
		expect(requestedLessonWindows(api)).toEqual([
			lessonOptionsWindow(localDay()),
		]);
		expect(result.current.queries).toHaveLength(1);
	});

	it("follows the chosen day, keeping the previous options while the new window loads", async () => {
		const laterDay = localDay(200);
		const laterLesson = {
			...SOCIOLOGY,
			starts_at: instantAt(200, 8),
			ends_at: instantAt(200, 9),
		};
		serveLessons(api, [PHILOSOPHY]);
		const laterGate = deferred<FakeApiResponse>();
		api.on(
			"GET",
			lessonsPagePath(lessonOptionsWindow(laterDay)),
			() => laterGate.promise,
		);
		const { result, rerender } = await renderOptions({
			activityDay: localDay(),
			chosenLessonId: null,
		});
		await waitFor(() =>
			expect(result.current.options).toEqual(lessonOptions([PHILOSOPHY])),
		);

		await rerender({ activityDay: laterDay, chosenLessonId: null });

		expect(result.current.options).toEqual(lessonOptions([PHILOSOPHY]));
		laterGate.resolve({ status: 200, body: lessonsPage([laterLesson]) });
		await waitFor(() =>
			expect(result.current.options).toEqual(lessonOptions([laterLesson])),
		);
		expect(requestedLessonWindows(api)).toEqual([
			lessonOptionsWindow(localDay()),
			lessonOptionsWindow(laterDay),
		]);
	});

	it("does not fetch the chosen lesson by id when the window has it", async () => {
		serveLessons(api, [PHILOSOPHY, SOCIOLOGY]);

		const { result } = await renderOptions({
			activityDay: localDay(),
			chosenLessonId: SOCIOLOGY.id,
		});

		await waitFor(() =>
			expect(result.current.options).toEqual(
				lessonOptions([PHILOSOPHY, SOCIOLOGY]),
			),
		);
		expect(api.requestsTo("GET", lessonPath(SOCIOLOGY.id))).toHaveLength(0);
		expect(result.current.queries).toHaveLength(1);
	});

	it("adds the chosen lesson out of the window, fetched by id, in start order", async () => {
		serveLessons(api, [PHILOSOPHY, LONG_AGO]);

		const { result } = await renderOptions({
			activityDay: localDay(),
			chosenLessonId: LONG_AGO.id,
		});

		await waitFor(() =>
			expect(result.current.options).toEqual(
				lessonOptions([LONG_AGO, PHILOSOPHY]),
			),
		);
		expect(api.requestsTo("GET", lessonPath(LONG_AGO.id))).toHaveLength(1);
		expect(result.current.queries).toHaveLength(2);
	});

	it("asks nothing while disabled", async () => {
		serveLessons(api);

		const { result } = await renderOptions({
			activityDay: null,
			chosenLessonId: HISTORY.id,
			enabled: false,
		});

		expect(result.current.options).toEqual([]);
		expect(result.current.queries[0].data).toBeUndefined();
		expect(requestedLessonWindows(api)).toEqual([]);
	});
});
