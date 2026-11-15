import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";
import { toUtcWindow, type UtcWindow } from "@/lib/dates";
import {
	ACTIVITIES_PATH,
	activitiesPage,
	activitiesPagePath,
	activityPath,
	EXERCISES,
	PARENTS_MEETING,
	READING,
	serveActivities,
} from "@/test-support/activity-fixtures";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	CANCELED_BIOLOGY,
	dayWindow,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonListRequests,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR } from "@/test-support/lesson-plan-fixtures";

import { bindApiAuth } from "./client";
import { queryKeys } from "./query-keys";
import {
	type Activity,
	type ActivityFilter,
	createActivity,
	createLesson,
	deleteActivity,
	fetchActivities,
	fetchActivity,
	fetchLesson,
	fetchLessons,
	type Lesson,
	type NewActivity,
	type NewLesson,
	updateActivity,
	updateLesson,
	useActivities,
	useActivity,
	useCreateActivity,
	useCreateLesson,
	useDeleteActivity,
	useLesson,
	useLessonsById,
	useLessonsInWindow,
	useUpdateActivity,
	useUpdateLesson,
} from "./schedule";

const ACCESS_TOKEN = "access-token";
const TODAY = dayWindow();
const TOMORROW = dayWindow(1);
// Hoje, amanhã e o dia seguinte: cabe a aula criada nos testes de criação.
const THIS_WEEK = toUtcWindow(localDay(-1), localDay(5));
const ONE_MINUTE_MS = 60 * 1000;
const UNKNOWN_ID = "ee000000-0000-4000-8000-00000000ffff";
const TODAY_SUMMARY = { lesson_plans: 0, lessons: 1, activities: 1 };
const NEW_LESSON = {
	lesson_plan_id: COLD_WAR.id,
	subject: "Geografia",
	starts_at: instantAt(2, 7, 30),
	ends_at: instantAt(2, 9, 10),
	class_group: "3º Médio B",
} satisfies NewLesson;
// Sem `title` no envio, a API dá à aula o nome da disciplina.
const CREATED_LESSON: Lesson = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-000000000009",
	lesson_plan: COLD_WAR.id,
	title: NEW_LESSON.subject,
	subject: NEW_LESSON.subject,
	location: "",
	class_group: NEW_LESSON.class_group,
	starts_at: NEW_LESSON.starts_at,
	ends_at: NEW_LESSON.ends_at,
};

const NEW_ACTIVITY = {
	lesson_id: null,
	title: "Correção de provas",
	description: "Corrigir as provas do 2º bimestre.",
	starts_at: instantAt(2, 15, 0),
} satisfies NewActivity;
const CREATED_ACTIVITY: Activity = {
	...PARENTS_MEETING,
	id: "aa000000-0000-4000-8000-000000000009",
	title: NEW_ACTIVITY.title,
	description: NEW_ACTIVITY.description,
	starts_at: NEW_ACTIVITY.starts_at,
};

// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
function newQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
			mutations: { gcTime: Number.POSITIVE_INFINITY },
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

function subjectsOf(lessons: Lesson[] | undefined) {
	return lessons?.map(({ subject }) => subject);
}

describe("schedule api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	function listRequests(page = 1) {
		return api.requestsTo("GET", lessonsPagePath(TODAY, page));
	}

	function detailRequests(lesson: Lesson) {
		return api.requestsTo("GET", lessonPath(lesson.id));
	}

	function serveTwoPages() {
		api.on("GET", lessonsPagePath(TODAY, 1), () => ({
			status: 200,
			body: lessonsPage([PHILOSOPHY, SOCIOLOGY], { nextPage: 2 }),
		}));
		api.on("GET", lessonsPagePath(TODAY, 2), () => ({
			status: 200,
			body: lessonsPage([HISTORY]),
		}));
	}

	beforeEach(() => {
		api = installFakeApi();
		queryClient = newQueryClient();
		unbindAuth = bindApiAuth({
			getAccessToken: () => ACCESS_TOKEN,
			onUnauthorized: async () => false,
		});
	});

	afterEach(async () => {
		// Desmonta antes de limpar o cache: a limpeza avisaria um hook ainda montado.
		await cleanup();
		unbindAuth();
		queryClient.clear();
	});

	describe("fetchLessons", () => {
		it("gathers the lessons of every page of the window, with the session token", async () => {
			serveTwoPages();

			await expect(fetchLessons(TODAY)).resolves.toEqual([
				PHILOSOPHY,
				SOCIOLOGY,
				HISTORY,
			]);
			expect(listRequests(1)[0].authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
			expect(listRequests(2)).toHaveLength(1);
		});

		it("sends both limits of the window to the API", async () => {
			serveLessons(api);

			await expect(fetchLessons(TOMORROW)).resolves.toEqual([SOCIOLOGY]);
			expect(requestedLessonWindows(api)).toEqual([TOMORROW]);
		});

		it("resolves to an empty list when there is no lesson in the window", async () => {
			serveLessons(api, [SOCIOLOGY]);

			await expect(fetchLessons(TODAY)).resolves.toEqual([]);
		});

		it("rejects with the error of the API", async () => {
			api.on("GET", lessonsPagePath(TODAY), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			await expect(fetchLessons(TODAY)).rejects.toMatchObject({
				code: "FORBIDDEN",
			});
		});

		it("rejects as network unavailable when there is no answer", async () => {
			api.failNetwork("GET", lessonsPagePath(TODAY));

			await expect(fetchLessons(TODAY)).rejects.toMatchObject({
				code: "NETWORK_UNAVAILABLE",
			});
		});
	});

	describe("fetchLesson", () => {
		it("asks for the lesson by id", async () => {
			serveLessons(api);

			await expect(fetchLesson(SOCIOLOGY.id)).resolves.toEqual(SOCIOLOGY);
		});

		it("rejects when the lesson does not exist", async () => {
			api.on("GET", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Aula não encontrada."),
			);

			await expect(fetchLesson(UNKNOWN_ID)).rejects.toMatchObject({
				code: "NOT_FOUND",
			});
		});
	});

	describe("createLesson", () => {
		it("posts the lesson as given and resolves to the created lesson", async () => {
			api.on("POST", LESSONS_PATH, () => ({
				status: 201,
				body: CREATED_LESSON,
			}));

			await expect(createLesson(NEW_LESSON)).resolves.toEqual(CREATED_LESSON);
			expect(api.requestsTo("POST", LESSONS_PATH)).toHaveLength(1);
			expect(api.requestsTo("POST", LESSONS_PATH)[0].body).toEqual(NEW_LESSON);
		});

		it("rejects with the field errors of the API", async () => {
			api.on("POST", LESSONS_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					ends_at: ["O término deve ser depois do início."],
				}),
			);

			await expect(createLesson(NEW_LESSON)).rejects.toMatchObject({
				code: "VALIDATION",
				details: { ends_at: ["O término deve ser depois do início."] },
			});
		});
	});

	describe("updateLesson", () => {
		it("patches only the given fields of the lesson and resolves to the updated lesson", async () => {
			const canceled = { ...PHILOSOPHY, is_canceled: true };
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => ({
				status: 200,
				body: canceled,
			}));

			await expect(
				updateLesson({ id: PHILOSOPHY.id, changes: { is_canceled: true } }),
			).resolves.toEqual(canceled);
			expect(
				api.requestsTo("PATCH", lessonPath(PHILOSOPHY.id))[0].body,
			).toEqual({ is_canceled: true });
		});

		it("sends null to remove the lesson plan", async () => {
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => ({
				status: 200,
				body: { ...PHILOSOPHY, lesson_plan: null },
			}));

			await updateLesson({
				id: PHILOSOPHY.id,
				changes: { lesson_plan_id: null },
			});

			expect(
				api.requestsTo("PATCH", lessonPath(PHILOSOPHY.id))[0].body,
			).toEqual({ lesson_plan_id: null });
		});

		it("rejects when the lesson does not exist", async () => {
			api.on("PATCH", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Aula não encontrada."),
			);

			await expect(
				updateLesson({ id: UNKNOWN_ID, changes: { subject: "Arte" } }),
			).rejects.toMatchObject({ code: "NOT_FOUND" });
		});
	});

	describe("useLessonsInWindow", () => {
		it("loads every page of the window under the key of the window", async () => {
			serveTwoPages();

			const { result } = await renderHook(() => useLessonsInWindow(TODAY), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([PHILOSOPHY, SOCIOLOGY, HISTORY]);
			expect(
				queryClient.getQueryData(queryKeys.lessonsInWindow(TODAY)),
			).toEqual([PHILOSOPHY, SOCIOLOGY, HISTORY]);
		});

		it("asks the API for the new window when the window changes", async () => {
			serveLessons(api);
			const { result, rerender } = await renderHook(
				({ window }: { window: UtcWindow }) => useLessonsInWindow(window),
				{ wrapper: providerOf(queryClient), initialProps: { window: TODAY } },
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ window: TOMORROW });

			await waitFor(() => expect(result.current.data).toEqual([SOCIOLOGY]));
			expect(requestedLessonWindows(api)).toEqual([TODAY, TOMORROW]);
		});

		it("has nothing to show while the new window loads", async () => {
			serveLessons(api);
			const tomorrowGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(TOMORROW), () => tomorrowGate.promise);
			const { result, rerender } = await renderHook(
				({ window }: { window: UtcWindow }) => useLessonsInWindow(window),
				{ wrapper: providerOf(queryClient), initialProps: { window: TODAY } },
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ window: TOMORROW });

			expect(result.current.data).toBeUndefined();
			tomorrowGate.resolve({ status: 200, body: lessonsPage([SOCIOLOGY]) });
			await waitFor(() => expect(result.current.data).toEqual([SOCIOLOGY]));
		});

		it("keeps the lessons of the previous window while the new one loads, when asked to", async () => {
			serveLessons(api);
			const tomorrowGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(TOMORROW), () => tomorrowGate.promise);
			const { result, rerender } = await renderHook(
				({ window }: { window: UtcWindow }) =>
					useLessonsInWindow(window, { keepPreviousWindow: true }),
				{ wrapper: providerOf(queryClient), initialProps: { window: TODAY } },
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ window: TOMORROW });

			expect(result.current.data).toEqual([
				PHILOSOPHY,
				HISTORY,
				CANCELED_BIOLOGY,
			]);
			tomorrowGate.resolve({ status: 200, body: lessonsPage([SOCIOLOGY]) });
			await waitFor(() => expect(result.current.data).toEqual([SOCIOLOGY]));
		});

		it("asks nothing while disabled", async () => {
			serveLessons(api);

			const { result } = await renderHook(
				() => useLessonsInWindow(TODAY, { enabled: false }),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toBeUndefined();
			expect(lessonListRequests(api)).toHaveLength(0);
		});

		it("exposes the error of a failed list", async () => {
			api.on("GET", lessonsPagePath(TODAY), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useLessonsInWindow(TODAY), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "FORBIDDEN" });
		});

		describe("opening from a wider window in cache", () => {
			const WEEK_LESSONS = [PHILOSOPHY, HISTORY, CANCELED_BIOLOGY, SOCIOLOGY];

			function cacheWindow(
				window: UtcWindow,
				lessons: Lesson[],
				updatedAt?: number,
			) {
				queryClient.setQueryData(queryKeys.lessonsInWindow(window), lessons, {
					updatedAt,
				});
			}

			it("opens with the lessons of the day cut out of the week, before the API answers", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				cacheWindow(THIS_WEEK, WEEK_LESSONS);

				const { result } = await renderHook(
					() => useLessonsInWindow(TODAY, { initialFromWiderWindow: true }),
					{ wrapper: providerOf(queryClient) },
				);

				expect(subjectsOf(result.current.data)).toEqual([
					"Filosofia",
					"História",
					"Biologia",
				]);
				await act(async () =>
					todayGate.resolve({ status: 200, body: lessonsPage([HISTORY]) }),
				);
			});

			it("keeps the age of the week, and still asks the API for the day", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				const weekUpdatedAt = Date.now() - 10 * ONE_MINUTE_MS;
				cacheWindow(THIS_WEEK, [PHILOSOPHY], weekUpdatedAt);

				const { result } = await renderHook(
					() => useLessonsInWindow(TODAY, { initialFromWiderWindow: true }),
					{ wrapper: providerOf(queryClient) },
				);

				expect(result.current.dataUpdatedAt).toBe(weekUpdatedAt);
				await act(async () =>
					todayGate.resolve({
						status: 200,
						body: lessonsPage([PHILOSOPHY, HISTORY, CANCELED_BIOLOGY]),
					}),
				);
				await waitFor(() =>
					expect(subjectsOf(result.current.data)).toEqual([
						"Filosofia",
						"História",
						"Biologia",
					]),
				);
				expect(requestedLessonWindows(api)).toEqual([TODAY]);
			});

			it("uses the newest of the windows that contain the day", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				const now = Date.now();
				cacheWindow(THIS_WEEK, [PHILOSOPHY], now - ONE_MINUTE_MS);
				cacheWindow(toUtcWindow(localDay(-7), localDay(7)), [HISTORY], now);
				cacheWindow(toUtcWindow(localDay(-1), localDay(1)), [SOCIOLOGY], 0);

				const { result } = await renderHook(
					() => useLessonsInWindow(TODAY, { initialFromWiderWindow: true }),
					{ wrapper: providerOf(queryClient) },
				);

				expect(subjectsOf(result.current.data)).toEqual(["História"]);
				await act(async () =>
					todayGate.resolve({ status: 200, body: lessonsPage([HISTORY]) }),
				);
			});

			it("ignores windows that do not contain the whole day, and lessons cached by id", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				cacheWindow(TOMORROW, [SOCIOLOGY]);
				cacheWindow(
					{
						startsAfter: instantAt(0, 12, 0),
						startsBefore: THIS_WEEK.startsBefore,
					},
					[CANCELED_BIOLOGY],
				);
				queryClient.setQueryData(queryKeys.lesson(PHILOSOPHY.id), PHILOSOPHY);

				const { result } = await renderHook(
					() => useLessonsInWindow(TODAY, { initialFromWiderWindow: true }),
					{ wrapper: providerOf(queryClient) },
				);

				expect(result.current.data).toBeUndefined();
				await act(async () =>
					todayGate.resolve({ status: 200, body: lessonsPage([HISTORY]) }),
				);
				await waitFor(() => expect(result.current.data).toEqual([HISTORY]));
			});

			it("ignores a list under the window prefix whose key does not carry a window", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				queryClient.setQueryData(
					[...queryKeys.lessonWindows, THIS_WEEK.startsAfter],
					WEEK_LESSONS,
				);

				const { result } = await renderHook(
					() => useLessonsInWindow(TODAY, { initialFromWiderWindow: true }),
					{ wrapper: providerOf(queryClient) },
				);

				expect(result.current.data).toBeUndefined();
				await act(async () =>
					todayGate.resolve({ status: 200, body: lessonsPage([HISTORY]) }),
				);
			});

			it("does not look at the cache of other windows unless asked to", async () => {
				const todayGate = deferred<FakeApiResponse>();
				api.on("GET", lessonsPagePath(TODAY), () => todayGate.promise);
				cacheWindow(THIS_WEEK, WEEK_LESSONS);

				const { result } = await renderHook(() => useLessonsInWindow(TODAY), {
					wrapper: providerOf(queryClient),
				});

				expect(result.current.data).toBeUndefined();
				await act(async () =>
					todayGate.resolve({ status: 200, body: lessonsPage([HISTORY]) }),
				);
			});
		});
	});

	describe("useLesson", () => {
		it("fetches the lesson and caches it under its own key", async () => {
			serveLessons(api);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual(SOCIOLOGY);
			expect(queryClient.getQueryData(queryKeys.lesson(SOCIOLOGY.id))).toEqual(
				SOCIOLOGY,
			);
			expect(detailRequests(SOCIOLOGY)).toHaveLength(1);
		});

		it("opens the lesson straight from a cached window, without a request", async () => {
			serveLessons(api);
			// Como no app, o dado recém-chegado vale por um tempo antes de ser buscado de novo.
			queryClient.setQueryDefaults(queryKeys.lesson(SOCIOLOGY.id), {
				staleTime: ONE_MINUTE_MS,
			});
			queryClient.setQueryData(queryKeys.lessonsInWindow(TODAY), [PHILOSOPHY]);
			queryClient.setQueryData(queryKeys.lessonsInWindow(THIS_WEEK), [
				PHILOSOPHY,
				SOCIOLOGY,
			]);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(SOCIOLOGY);
			expect(detailRequests(SOCIOLOGY)).toHaveLength(0);
		});

		it("takes the lesson from the window fetched last when more than one has it", async () => {
			const renamedSociology = { ...SOCIOLOGY, subject: "Sociologia II" };
			serveLessons(api);
			queryClient.setQueryDefaults(queryKeys.lesson(SOCIOLOGY.id), {
				staleTime: Number.POSITIVE_INFINITY,
			});
			queryClient.setQueryData(
				queryKeys.lessonsInWindow(TOMORROW),
				[SOCIOLOGY],
				{
					updatedAt: 1,
				},
			);
			queryClient.setQueryData(
				queryKeys.lessonsInWindow(THIS_WEEK),
				[renamedSociology],
				{ updatedAt: 2 },
			);
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow(2)), [
				CANCELED_BIOLOGY,
			]);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(renamedSociology);
			expect(
				queryClient.getQueryState(queryKeys.lesson(SOCIOLOGY.id))
					?.dataUpdatedAt,
			).toBe(2);
			expect(detailRequests(SOCIOLOGY)).toHaveLength(0);
		});

		it("fetches the lesson when no cached window has it", async () => {
			serveLessons(api);
			queryClient.setQueryData(queryKeys.lessonsInWindow(TODAY), [PHILOSOPHY]);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(detailRequests(SOCIOLOGY)).toHaveLength(1);
		});

		it("fetches again a lesson taken from an outdated window", async () => {
			const updatedSociology = { ...SOCIOLOGY, subject: "Sociologia II" };
			// A resposta fica retida: sem isso, sob carga, a nova busca termina antes da primeira
			// asserção e o dado da lista nunca é observado.
			const detailGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPath(SOCIOLOGY.id), () => detailGate.promise);
			queryClient.setQueryData(
				queryKeys.lessonsInWindow(TOMORROW),
				[SOCIOLOGY],
				{
					updatedAt: 1,
				},
			);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(SOCIOLOGY);
			detailGate.resolve({ status: 200, body: updatedSociology });
			await waitFor(() =>
				expect(result.current.data).toEqual(updatedSociology),
			);
		});

		it("exposes the error when the lesson does not exist", async () => {
			api.on("GET", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Aula não encontrada."),
			);

			const { result } = await renderHook(() => useLesson(UNKNOWN_ID), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "NOT_FOUND" });
		});
	});

	describe("useLessonsById", () => {
		it("fetches each lesson by id, giving one result per id, in order", async () => {
			serveLessons(api);

			const { result } = await renderHook(
				() => useLessonsById([SOCIOLOGY.id, HISTORY.id]),
				{ wrapper: providerOf(queryClient) },
			);

			await waitFor(() =>
				expect(result.current.map(({ data }) => data)).toEqual([
					SOCIOLOGY,
					HISTORY,
				]),
			);
			expect(queryClient.getQueryData(queryKeys.lesson(HISTORY.id))).toEqual(
				HISTORY,
			);
			expect(lessonListRequests(api)).toHaveLength(0);
		});

		it("takes the lesson from a cached window, without a request", async () => {
			serveLessons(api);
			queryClient.setQueryDefaults(queryKeys.lesson(HISTORY.id), {
				staleTime: ONE_MINUTE_MS,
			});
			queryClient.setQueryData(queryKeys.lessonsInWindow(TODAY), [HISTORY]);

			const { result } = await renderHook(() => useLessonsById([HISTORY.id]), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current[0].data).toEqual(HISTORY);
			expect(detailRequests(HISTORY)).toHaveLength(0);
		});

		it("gives no result without ids", async () => {
			const { result } = await renderHook(() => useLessonsById([]), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current).toEqual([]);
		});

		it("exposes the error of the lesson that could not be fetched", async () => {
			serveLessons(api, [HISTORY]);
			api.on("GET", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Aula não encontrada."),
			);

			const { result } = await renderHook(
				() => useLessonsById([HISTORY.id, UNKNOWN_ID]),
				{ wrapper: providerOf(queryClient) },
			);

			await waitFor(() => expect(result.current[1].isError).toBe(true));
			expect(result.current[1].error).toMatchObject({ code: "NOT_FOUND" });
			expect(result.current[0].data).toEqual(HISTORY);
		});
	});

	describe("useCreateLesson", () => {
		async function renderListAndCreation() {
			const rendered = await renderHook(
				() => {
					const list = useLessonsInWindow(THIS_WEEK);
					return {
						subjects: subjectsOf(list.data),
						isListLoaded: list.isSuccess,
						creation: useCreateLesson(),
					};
				},
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.isListLoaded).toBe(true),
			);
			return rendered;
		}

		it("marks the daily summary as outdated after creating a lesson", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("POST", LESSONS_PATH, () => ({
				status: 201,
				body: CREATED_LESSON,
			}));
			queryClient.setQueryData(queryKeys.dailySummary(TODAY), TODAY_SUMMARY);
			const { result } = await renderListAndCreation();

			await act(async () => {
				await result.current.creation.mutateAsync(NEW_LESSON);
			});

			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY))?.isInvalidated,
			).toBe(true);
		});

		it("creates the lesson and only finishes with the list fetched again", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("POST", LESSONS_PATH, () => {
				serveLessons(api, [PHILOSOPHY, CREATED_LESSON]);
				return { status: 201, body: CREATED_LESSON };
			});
			const { result } = await renderListAndCreation();

			let created: Lesson | undefined;
			await act(async () => {
				created = await result.current.creation.mutateAsync(NEW_LESSON);
			});

			expect(created).toEqual(CREATED_LESSON);
			expect(lessonListRequests(api)).toHaveLength(2);
			// O cache já está atualizado quando a mutação termina; a nova renderização chega depois,
			// pelo agendamento de notificações do TanStack Query.
			await waitFor(() =>
				expect(result.current.subjects).toEqual(["Filosofia", "Geografia"]),
			);
		});

		it("keeps the created lesson as its detail, without asking the API for it", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("POST", LESSONS_PATH, () => ({
				status: 201,
				body: CREATED_LESSON,
			}));
			const { result } = await renderListAndCreation();

			await act(async () => {
				await result.current.creation.mutateAsync(NEW_LESSON);
			});

			expect(
				queryClient.getQueryData(queryKeys.lesson(CREATED_LESSON.id)),
			).toEqual(CREATED_LESSON);
			expect(detailRequests(CREATED_LESSON)).toHaveLength(0);
		});

		it("keeps the list as it was when the creation fails", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("POST", LESSONS_PATH, () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);
			const { result } = await renderListAndCreation();

			await act(async () => {
				result.current.creation.mutate(NEW_LESSON);
			});

			await waitFor(() => expect(result.current.creation.isError).toBe(true));
			expect(result.current.creation.error).toMatchObject({
				code: "INTERNAL_ERROR",
			});
			expect(result.current.subjects).toEqual(["Filosofia"]);
			expect(lessonListRequests(api)).toHaveLength(1);
		});
	});

	describe("useUpdateLesson", () => {
		async function renderLessonAndUpdate() {
			const rendered = await renderHook(
				() => {
					const list = useLessonsInWindow(THIS_WEEK);
					const detail = useLesson(PHILOSOPHY.id);
					return {
						listed: list.data?.find(({ id }) => id === PHILOSOPHY.id),
						detailed: detail.data,
						isListLoaded: list.isSuccess,
						update: useUpdateLesson(),
					};
				},
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.isListLoaded).toBe(true),
			);
			return rendered;
		}

		it("cancels the lesson, keeps the answer as the detail and only finishes with the window fetched again", async () => {
			const canceled = { ...PHILOSOPHY, is_canceled: true };
			serveLessons(api, [PHILOSOPHY]);
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => {
				serveLessons(api, [canceled]);
				return { status: 200, body: canceled };
			});
			const { result } = await renderLessonAndUpdate();
			const detailRequestsBefore = detailRequests(PHILOSOPHY).length;

			await act(async () => {
				await result.current.update.mutateAsync({
					id: PHILOSOPHY.id,
					changes: { is_canceled: true },
				});
			});

			expect(
				queryClient.getQueryData(queryKeys.lessonsInWindow(THIS_WEEK)),
			).toEqual([canceled]);
			expect(queryClient.getQueryData(queryKeys.lesson(PHILOSOPHY.id))).toEqual(
				canceled,
			);
			await waitFor(() => expect(result.current.listed).toEqual(canceled));
			expect(result.current.detailed).toEqual(canceled);
			// O detalhe veio da resposta do `PATCH`: a API não foi consultada de novo por ele.
			expect(detailRequests(PHILOSOPHY)).toHaveLength(detailRequestsBefore);
		});

		it("removes the lesson plan with a null id", async () => {
			const unlinked = { ...PHILOSOPHY, lesson_plan: null };
			serveLessons(api, [PHILOSOPHY]);
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => {
				serveLessons(api, [unlinked]);
				return { status: 200, body: unlinked };
			});
			const { result } = await renderLessonAndUpdate();

			await act(async () => {
				await result.current.update.mutateAsync({
					id: PHILOSOPHY.id,
					changes: { lesson_plan_id: null },
				});
			});

			expect(queryClient.getQueryData(queryKeys.lesson(PHILOSOPHY.id))).toEqual(
				unlinked,
			);
			await waitFor(() =>
				expect(result.current.detailed?.lesson_plan).toBeNull(),
			);
		});

		it("keeps list and detail as they were when the update fails", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					subject: ["Informe a disciplina."],
				}),
			);
			const { result } = await renderLessonAndUpdate();

			await act(async () => {
				result.current.update.mutate({
					id: PHILOSOPHY.id,
					changes: { subject: "" },
				});
			});

			await waitFor(() => expect(result.current.update.isError).toBe(true));
			expect(result.current.update.error).toMatchObject({
				code: "VALIDATION",
				details: { subject: ["Informe a disciplina."] },
			});
			expect(result.current.listed).toEqual(PHILOSOPHY);
			expect(lessonListRequests(api)).toHaveLength(1);
		});

		it("exposes the failure of an update sent without network", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.failNetwork("PATCH", lessonPath(PHILOSOPHY.id));
			const { result } = await renderLessonAndUpdate();

			await act(async () => {
				result.current.update.mutate({
					id: PHILOSOPHY.id,
					changes: { is_canceled: true },
				});
			});

			await waitFor(() => expect(result.current.update.isError).toBe(true));
			expect(result.current.update.error).toMatchObject({
				code: "NETWORK_UNAVAILABLE",
			});
		});
	});
});

function titlesOf(activities: Activity[] | undefined) {
	return activities?.map(({ title }) => title);
}

describe("schedule api: activities", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	function listRequests(page = 1) {
		return api.requestsTo("GET", activitiesPagePath(page));
	}

	function detailRequests(activity: Pick<Activity, "id">) {
		return api.requestsTo("GET", activityPath(activity.id));
	}

	function serveTwoPages() {
		api.on("GET", activitiesPagePath(1), () => ({
			status: 200,
			body: activitiesPage([READING, EXERCISES], { nextPage: 2 }),
		}));
		api.on("GET", activitiesPagePath(2), () => ({
			status: 200,
			body: activitiesPage([PARENTS_MEETING]),
		}));
	}

	beforeEach(() => {
		api = installFakeApi();
		queryClient = newQueryClient();
		unbindAuth = bindApiAuth({
			getAccessToken: () => ACCESS_TOKEN,
			onUnauthorized: async () => false,
		});
	});

	afterEach(async () => {
		await cleanup();
		unbindAuth();
		queryClient.clear();
	});

	describe("fetchActivities", () => {
		it("gathers the activities of every page, with the session token", async () => {
			serveTwoPages();

			await expect(fetchActivities("all")).resolves.toEqual([
				READING,
				EXERCISES,
				PARENTS_MEETING,
			]);
			expect(listRequests(1)[0].authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
			expect(listRequests(2)).toHaveLength(1);
		});

		it("resolves to an empty list when there is no activity", async () => {
			serveActivities(api, []);

			await expect(fetchActivities("all")).resolves.toEqual([]);
		});

		it("rejects as network unavailable when there is no answer", async () => {
			api.failNetwork("GET", activitiesPagePath());

			await expect(fetchActivities("all")).rejects.toMatchObject({
				code: "NETWORK_UNAVAILABLE",
			});
		});

		it("asks only for the activities linked to a lesson on Com aula", async () => {
			api.on("GET", `${activitiesPagePath()}&has_lesson=true`, () => ({
				status: 200,
				body: activitiesPage([READING, EXERCISES]),
			}));

			await expect(fetchActivities("with-lesson")).resolves.toEqual([
				READING,
				EXERCISES,
			]);
		});

		it("asks only for the activities without a lesson on Avulsas", async () => {
			api.on("GET", `${activitiesPagePath()}&has_lesson=false`, () => ({
				status: 200,
				body: activitiesPage([PARENTS_MEETING]),
			}));

			await expect(fetchActivities("standalone")).resolves.toEqual([
				PARENTS_MEETING,
			]);
		});

		it("sends the filter on every page", async () => {
			api.on("GET", `${activitiesPagePath(1)}&has_lesson=true`, () => ({
				status: 200,
				body: activitiesPage([READING], { nextPage: 2 }),
			}));
			api.on("GET", `${activitiesPagePath(2)}&has_lesson=true`, () => ({
				status: 200,
				body: activitiesPage([EXERCISES]),
			}));

			await expect(fetchActivities("with-lesson")).resolves.toEqual([
				READING,
				EXERCISES,
			]);
		});
	});

	describe("fetchActivity", () => {
		it("asks for the activity by id", async () => {
			serveActivities(api);

			await expect(fetchActivity(EXERCISES.id)).resolves.toEqual(EXERCISES);
		});

		it("rejects when the activity does not exist", async () => {
			api.on("GET", activityPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Atividade não encontrada."),
			);

			await expect(fetchActivity(UNKNOWN_ID)).rejects.toMatchObject({
				code: "NOT_FOUND",
			});
		});
	});

	describe("createActivity", () => {
		it("posts the activity as given and resolves to the created activity", async () => {
			api.on("POST", ACTIVITIES_PATH, () => ({
				status: 201,
				body: CREATED_ACTIVITY,
			}));

			await expect(createActivity(NEW_ACTIVITY)).resolves.toEqual(
				CREATED_ACTIVITY,
			);
			expect(api.requestsTo("POST", ACTIVITIES_PATH)[0].body).toEqual(
				NEW_ACTIVITY,
			);
		});

		it("rejects with the field errors of the API", async () => {
			api.on("POST", ACTIVITIES_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					description: ["Este campo é obrigatório."],
				}),
			);

			await expect(createActivity(NEW_ACTIVITY)).rejects.toMatchObject({
				code: "VALIDATION",
				details: { description: ["Este campo é obrigatório."] },
			});
		});
	});

	describe("updateActivity", () => {
		it("patches only the given fields and resolves to the updated activity", async () => {
			const done = { ...READING, is_done: true };
			api.on("PATCH", activityPath(READING.id), () => ({
				status: 200,
				body: done,
			}));

			await expect(
				updateActivity({ id: READING.id, changes: { is_done: true } }),
			).resolves.toEqual(done);
			expect(api.requestsTo("PATCH", activityPath(READING.id))[0].body).toEqual(
				{ is_done: true },
			);
		});

		it("rejects when the activity does not exist", async () => {
			api.on("PATCH", activityPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Atividade não encontrada."),
			);

			await expect(
				updateActivity({ id: UNKNOWN_ID, changes: { is_done: false } }),
			).rejects.toMatchObject({ code: "NOT_FOUND" });
		});
	});

	describe("deleteActivity", () => {
		it("deletes the activity by id and resolves without a value", async () => {
			api.on("DELETE", activityPath(READING.id), () => ({ status: 204 }));

			await expect(deleteActivity(READING.id)).resolves.toBeUndefined();
			expect(api.requestsTo("DELETE", activityPath(READING.id))).toHaveLength(
				1,
			);
		});

		it("rejects with the error of the API", async () => {
			api.on("DELETE", activityPath(READING.id), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			await expect(deleteActivity(READING.id)).rejects.toMatchObject({
				code: "FORBIDDEN",
			});
		});
	});

	describe("useActivities", () => {
		it("loads every page under the list key", async () => {
			serveTwoPages();

			const { result } = await renderHook(() => useActivities(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([
				READING,
				EXERCISES,
				PARENTS_MEETING,
			]);
			expect(queryClient.getQueryData(queryKeys.activitiesList("all"))).toEqual(
				[READING, EXERCISES, PARENTS_MEETING],
			);
		});

		it("exposes the error of a failed list", async () => {
			api.on("GET", activitiesPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useActivities(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "FORBIDDEN" });
		});

		it("keeps each filter under a key of its own", async () => {
			api.on("GET", `${activitiesPagePath()}&has_lesson=false`, () => ({
				status: 200,
				body: activitiesPage([PARENTS_MEETING]),
			}));

			const { result } = await renderHook(() => useActivities("standalone"), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(
				queryClient.getQueryData(queryKeys.activitiesList("standalone")),
			).toEqual([PARENTS_MEETING]);
			expect(
				queryClient.getQueryData(queryKeys.activitiesList("all")),
			).toBeUndefined();
		});

		it("keeps the list of the previous filter while the new one loads", async () => {
			serveActivities(api);
			const standalonePage = deferred<FakeApiResponse>();
			api.on(
				"GET",
				`${activitiesPagePath()}&has_lesson=false`,
				() => standalonePage.promise,
			);
			const { result, rerender } = await renderHook(
				({ filter }: { filter: ActivityFilter }) => useActivities(filter),
				{
					wrapper: providerOf(queryClient),
					initialProps: { filter: "all" as ActivityFilter },
				},
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ filter: "standalone" });

			expect(result.current.isPlaceholderData).toBe(true);
			expect(titlesOf(result.current.data)).toEqual([
				READING.title,
				EXERCISES.title,
				PARENTS_MEETING.title,
			]);

			await act(async () => {
				standalonePage.resolve({
					status: 200,
					body: activitiesPage([PARENTS_MEETING]),
				});
			});

			await waitFor(() =>
				expect(result.current.data).toEqual([PARENTS_MEETING]),
			);
			expect(result.current.isPlaceholderData).toBe(false);
		});
	});

	describe("useActivity", () => {
		it("fetches the activity and caches it under its own key", async () => {
			serveActivities(api);

			const { result } = await renderHook(() => useActivity(EXERCISES.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual(EXERCISES);
			expect(
				queryClient.getQueryData(queryKeys.activity(EXERCISES.id)),
			).toEqual(EXERCISES);
			expect(detailRequests(EXERCISES)).toHaveLength(1);
		});

		it("opens the activity straight from the cached list, without a request", async () => {
			serveActivities(api);
			queryClient.setQueryDefaults(queryKeys.activity(EXERCISES.id), {
				staleTime: ONE_MINUTE_MS,
			});
			queryClient.setQueryData(queryKeys.activitiesList("all"), [
				READING,
				EXERCISES,
			]);

			const { result } = await renderHook(() => useActivity(EXERCISES.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(EXERCISES);
			expect(detailRequests(EXERCISES)).toHaveLength(0);
		});

		it("opens the activity from the list of any filter, preferring the one fetched last", async () => {
			serveActivities(api);
			queryClient.setQueryDefaults(queryKeys.activity(READING.id), {
				staleTime: ONE_MINUTE_MS,
			});
			const renamed = { ...READING, title: "Leitura Cap. 5" };
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING], {
				updatedAt: Date.now() - ONE_MINUTE_MS,
			});
			queryClient.setQueryData(queryKeys.activitiesList("with-lesson"), [
				renamed,
			]);

			const { result } = await renderHook(() => useActivity(READING.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(renamed);
			expect(detailRequests(READING)).toHaveLength(0);
		});

		it("fetches the activity by id when the cached list does not have it", async () => {
			serveActivities(api);
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);

			const { result } = await renderHook(() => useActivity(EXERCISES.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.data).toEqual(EXERCISES));
			expect(detailRequests(EXERCISES)).toHaveLength(1);
		});

		it("exposes the error when the activity does not exist", async () => {
			api.on("GET", activityPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Atividade não encontrada."),
			);

			const { result } = await renderHook(() => useActivity(UNKNOWN_ID), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "NOT_FOUND" });
		});
	});

	describe("useCreateActivity", () => {
		async function renderListAndCreation() {
			const rendered = await renderHook(
				() => {
					const list = useActivities();
					return {
						titles: titlesOf(list.data),
						isListLoaded: list.isSuccess,
						creation: useCreateActivity(),
					};
				},
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.isListLoaded).toBe(true),
			);
			return rendered;
		}

		it("marks the daily summary as outdated after creating an activity", async () => {
			serveActivities(api, [READING]);
			api.on("POST", ACTIVITIES_PATH, () => ({
				status: 201,
				body: CREATED_ACTIVITY,
			}));
			queryClient.setQueryData(queryKeys.dailySummary(TODAY), TODAY_SUMMARY);
			const { result } = await renderListAndCreation();

			await act(async () => {
				await result.current.creation.mutateAsync(NEW_ACTIVITY);
			});

			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY))?.isInvalidated,
			).toBe(true);
		});

		it("creates the activity and only finishes with the list fetched again", async () => {
			serveActivities(api, [READING]);
			api.on("POST", ACTIVITIES_PATH, () => {
				serveActivities(api, [READING, CREATED_ACTIVITY]);
				return { status: 201, body: CREATED_ACTIVITY };
			});
			const { result } = await renderListAndCreation();

			let created: Activity | undefined;
			await act(async () => {
				created = await result.current.creation.mutateAsync(NEW_ACTIVITY);
			});

			expect(created).toEqual(CREATED_ACTIVITY);
			expect(listRequests()).toHaveLength(2);
			// O detalhe da atividade criada veio da resposta do `POST`.
			expect(
				queryClient.getQueryData(queryKeys.activity(CREATED_ACTIVITY.id)),
			).toEqual(CREATED_ACTIVITY);
			expect(detailRequests(CREATED_ACTIVITY)).toHaveLength(0);
			await waitFor(() =>
				expect(result.current.titles).toEqual([
					READING.title,
					CREATED_ACTIVITY.title,
				]),
			);
		});

		it("keeps the list as it was when the creation fails", async () => {
			serveActivities(api, [READING]);
			api.on("POST", ACTIVITIES_PATH, () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);
			const { result } = await renderListAndCreation();

			await act(async () => {
				result.current.creation.mutate(NEW_ACTIVITY);
			});

			await waitFor(() => expect(result.current.creation.isError).toBe(true));
			expect(result.current.titles).toEqual([READING.title]);
			expect(listRequests()).toHaveLength(1);
		});
	});

	describe("useUpdateActivity", () => {
		async function renderActivityAndUpdate() {
			const rendered = await renderHook(
				() => {
					const list = useActivities();
					const detail = useActivity(READING.id);
					return {
						listed: list.data?.find(({ id }) => id === READING.id),
						detailed: detail.data,
						isListLoaded: list.isSuccess,
						update: useUpdateActivity(),
					};
				},
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.isListLoaded).toBe(true),
			);
			return rendered;
		}

		it("marks the activity as done, keeps the answer as the detail and only finishes with the list fetched again", async () => {
			const done = { ...READING, is_done: true };
			serveActivities(api, [READING]);
			api.on("PATCH", activityPath(READING.id), () => {
				serveActivities(api, [done]);
				return { status: 200, body: done };
			});
			const { result } = await renderActivityAndUpdate();
			const detailRequestsBefore = detailRequests(READING).length;

			await act(async () => {
				await result.current.update.mutateAsync({
					id: READING.id,
					changes: { is_done: true },
				});
			});

			expect(listRequests()).toHaveLength(2);
			expect(queryClient.getQueryData(queryKeys.activity(READING.id))).toEqual(
				done,
			);
			// O detalhe veio da resposta do `PATCH`: a API não foi consultada de novo por ele.
			expect(detailRequests(READING)).toHaveLength(detailRequestsBefore);
			await waitFor(() => expect(result.current.listed).toEqual(done));
			expect(result.current.detailed).toEqual(done);
		});

		it("keeps list and detail as they were when the update fails", async () => {
			serveActivities(api, [READING]);
			api.on("PATCH", activityPath(READING.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					title: ["Informe o título."],
				}),
			);
			const { result } = await renderActivityAndUpdate();

			await act(async () => {
				result.current.update.mutate({
					id: READING.id,
					changes: { title: "" },
				});
			});

			await waitFor(() => expect(result.current.update.isError).toBe(true));
			expect(result.current.listed).toEqual(READING);
			expect(listRequests()).toHaveLength(1);
		});
	});

	describe("useDeleteActivity", () => {
		async function renderActivityAndDeletion() {
			const rendered = await renderHook(
				() => {
					const list = useActivities();
					const detail = useActivity(READING.id);
					return {
						titles: titlesOf(list.data),
						detailed: detail.data,
						isListLoaded: list.isSuccess,
						deletion: useDeleteActivity(),
					};
				},
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.isListLoaded).toBe(true),
			);
			return rendered;
		}

		it("marks the daily summary as outdated after deleting an activity", async () => {
			serveActivities(api, [READING, PARENTS_MEETING]);
			api.on("DELETE", activityPath(READING.id), () => ({ status: 204 }));
			queryClient.setQueryData(queryKeys.dailySummary(TODAY), TODAY_SUMMARY);
			const { result } = await renderActivityAndDeletion();

			await act(async () => {
				await result.current.deletion.mutateAsync(READING.id);
			});

			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY))?.isInvalidated,
			).toBe(true);
		});

		it("deletes the activity and only finishes with the list fetched again", async () => {
			serveActivities(api, [READING, PARENTS_MEETING]);
			api.on("DELETE", activityPath(READING.id), () => {
				serveActivities(api, [PARENTS_MEETING]);
				return { status: 204 };
			});
			const { result } = await renderActivityAndDeletion();

			await act(async () => {
				await result.current.deletion.mutateAsync(READING.id);
			});

			expect(listRequests()).toHaveLength(2);
			await waitFor(() =>
				expect(result.current.titles).toEqual([PARENTS_MEETING.title]),
			);
		});

		it("does not ask again for the detail of the deleted activity", async () => {
			serveActivities(api, [READING, PARENTS_MEETING]);
			api.on("DELETE", activityPath(READING.id), () => ({ status: 204 }));
			const { result } = await renderActivityAndDeletion();
			await waitFor(() => expect(result.current.detailed).toEqual(READING));
			const detailRequestsBefore = detailRequests(READING).length;

			await act(async () => {
				await result.current.deletion.mutateAsync(READING.id);
			});

			expect(detailRequests(READING)).toHaveLength(detailRequestsBefore);
			expect(
				queryClient.getQueryState(queryKeys.activity(READING.id))
					?.isInvalidated,
			).toBe(false);
		});

		it("keeps the list as it was when the deletion fails", async () => {
			serveActivities(api, [READING]);
			const deleteGate = deferred<FakeApiResponse>();
			api.on("DELETE", activityPath(READING.id), () => deleteGate.promise);
			const { result } = await renderActivityAndDeletion();

			await act(async () => {
				result.current.deletion.mutate(READING.id);
			});
			await waitFor(() => expect(result.current.deletion.isPending).toBe(true));
			await act(async () =>
				deleteGate.resolve(errorResponse(500, "INTERNAL_ERROR", "Erro.")),
			);

			await waitFor(() => expect(result.current.deletion.isError).toBe(true));
			expect(result.current.titles).toEqual([READING.title]);
			expect(listRequests()).toHaveLength(1);
		});
	});
});
