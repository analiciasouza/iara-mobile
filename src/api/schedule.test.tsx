import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	CANCELED_BIOLOGY,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	PHILOSOPHY,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import { COLD_WAR } from "@/test-support/lesson-plan-fixtures";

import { bindApiAuth } from "./client";
import { queryKeys } from "./query-keys";
import {
	createLesson,
	fetchLesson,
	fetchLessons,
	type Lesson,
	type NewLesson,
	updateLesson,
	useCreateLesson,
	useLesson,
	useLessons,
	useUpdateLesson,
} from "./schedule";

const ACCESS_TOKEN = "access-token";
const ONE_MINUTE_MS = 60 * 1000;
const UNKNOWN_ID = "ee000000-0000-4000-8000-00000000ffff";
const NEW_LESSON: NewLesson = {
	lesson_plan_id: COLD_WAR.id,
	title: "Geografia",
	subject: "Geografia",
	starts_at: instantAt(2, 7, 30),
	ends_at: instantAt(2, 9, 10),
	location: "3º Médio B • Sala 14",
};
const CREATED_LESSON: Lesson = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-000000000009",
	lesson_plan: COLD_WAR.id,
	title: NEW_LESSON.title,
	subject: NEW_LESSON.subject,
	starts_at: NEW_LESSON.starts_at,
	ends_at: NEW_LESSON.ends_at,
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
		return api.requestsTo("GET", lessonsPagePath(page));
	}

	function detailRequests(lesson: Lesson) {
		return api.requestsTo("GET", lessonPath(lesson.id));
	}

	function serveTwoPages() {
		api.on("GET", lessonsPagePath(1), () => ({
			status: 200,
			body: lessonsPage([PHILOSOPHY, SOCIOLOGY], { nextPage: 2 }),
		}));
		api.on("GET", lessonsPagePath(2), () => ({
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
		it("gathers the lessons of every page, with the session token and no date window", async () => {
			serveTwoPages();

			await expect(fetchLessons()).resolves.toEqual([
				PHILOSOPHY,
				SOCIOLOGY,
				HISTORY,
			]);
			expect(listRequests(1)[0].authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
			expect(listRequests(2)).toHaveLength(1);
		});

		it("resolves to an empty list when there is no lesson", async () => {
			serveLessons(api, []);

			await expect(fetchLessons()).resolves.toEqual([]);
		});

		it("rejects with the error of the API", async () => {
			api.on("GET", lessonsPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			await expect(fetchLessons()).rejects.toMatchObject({
				code: "FORBIDDEN",
			});
		});

		it("rejects as network unavailable when there is no answer", async () => {
			api.failNetwork("GET", lessonsPagePath());

			await expect(fetchLessons()).rejects.toMatchObject({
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
		it("posts the lesson as given and resolves without a value", async () => {
			api.on("POST", LESSONS_PATH, () => ({ status: 201, body: NEW_LESSON }));

			await expect(createLesson(NEW_LESSON)).resolves.toBeUndefined();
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
		it("patches only the given fields of the lesson and resolves without a value", async () => {
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => ({
				status: 200,
				body: { is_canceled: true },
			}));

			await expect(
				updateLesson({ id: PHILOSOPHY.id, changes: { is_canceled: true } }),
			).resolves.toBeUndefined();
			expect(
				api.requestsTo("PATCH", lessonPath(PHILOSOPHY.id))[0].body,
			).toEqual({ is_canceled: true });
		});

		it("sends null to remove the lesson plan", async () => {
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => ({
				status: 200,
				body: { lesson_plan_id: null },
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

	describe("useLessons", () => {
		it("loads every page under the list key", async () => {
			serveTwoPages();

			const { result } = await renderHook(() => useLessons(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([PHILOSOPHY, SOCIOLOGY, HISTORY]);
			expect(queryClient.getQueryData(queryKeys.lessonsList)).toEqual([
				PHILOSOPHY,
				SOCIOLOGY,
				HISTORY,
			]);
		});

		it("gives the screen what select returns, keeping every lesson in cache", async () => {
			serveLessons(api);

			const { result } = await renderHook(
				() =>
					useLessons((lessons) =>
						lessons.filter(({ is_canceled }) => is_canceled),
					),
				{ wrapper: providerOf(queryClient) },
			);

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([CANCELED_BIOLOGY]);
			expect(
				queryClient.getQueryData<Lesson[]>(queryKeys.lessonsList),
			).toHaveLength(4);
		});

		it("exposes the error of a failed list", async () => {
			api.on("GET", lessonsPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useLessons(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "FORBIDDEN" });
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

		it("opens the lesson straight from the cached list, without a request", async () => {
			serveLessons(api);
			// Como no app, o dado recém-chegado vale por um tempo antes de ser buscado de novo.
			queryClient.setQueryDefaults(queryKeys.lesson(SOCIOLOGY.id), {
				staleTime: ONE_MINUTE_MS,
			});
			queryClient.setQueryData(queryKeys.lessonsList, [PHILOSOPHY, SOCIOLOGY]);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(SOCIOLOGY);
			expect(detailRequests(SOCIOLOGY)).toHaveLength(0);
		});

		it("fetches the lesson when the cached list does not have it", async () => {
			serveLessons(api);
			queryClient.setQueryData(queryKeys.lessonsList, [PHILOSOPHY]);

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(detailRequests(SOCIOLOGY)).toHaveLength(1);
		});

		it("fetches again a lesson taken from an outdated list", async () => {
			const updatedSociology = { ...SOCIOLOGY, subject: "Sociologia II" };
			api.on("GET", lessonPath(SOCIOLOGY.id), () => ({
				status: 200,
				body: updatedSociology,
			}));
			queryClient.setQueryData(queryKeys.lessonsList, [SOCIOLOGY], {
				updatedAt: 1,
			});

			const { result } = await renderHook(() => useLesson(SOCIOLOGY.id), {
				wrapper: providerOf(queryClient),
			});

			expect(result.current.data).toEqual(SOCIOLOGY);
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

	describe("useCreateLesson", () => {
		async function renderListAndCreation() {
			const rendered = await renderHook(
				() => {
					const list = useLessons();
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

		it("creates the lesson and only finishes with the list fetched again", async () => {
			serveLessons(api, [PHILOSOPHY]);
			api.on("POST", LESSONS_PATH, () => {
				serveLessons(api, [PHILOSOPHY, CREATED_LESSON]);
				return { status: 201, body: NEW_LESSON };
			});
			const { result } = await renderListAndCreation();

			await act(async () => {
				await result.current.creation.mutateAsync(NEW_LESSON);
			});

			expect(result.current.subjects).toEqual(["Filosofia", "Geografia"]);
			expect(listRequests()).toHaveLength(2);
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
			expect(listRequests()).toHaveLength(1);
		});
	});

	describe("useUpdateLesson", () => {
		async function renderLessonAndUpdate() {
			const rendered = await renderHook(
				() => {
					const list = useLessons();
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

		it("cancels the lesson and only finishes with list and detail fetched again", async () => {
			const canceled = { ...PHILOSOPHY, is_canceled: true };
			serveLessons(api, [PHILOSOPHY]);
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => {
				serveLessons(api, [canceled]);
				return { status: 200, body: { is_canceled: true } };
			});
			const { result } = await renderLessonAndUpdate();

			await act(async () => {
				await result.current.update.mutateAsync({
					id: PHILOSOPHY.id,
					changes: { is_canceled: true },
				});
			});

			expect(result.current.listed).toEqual(canceled);
			expect(result.current.detailed).toEqual(canceled);
		});

		it("removes the lesson plan with a null id", async () => {
			const unlinked = { ...PHILOSOPHY, lesson_plan: null };
			serveLessons(api, [PHILOSOPHY]);
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => {
				serveLessons(api, [unlinked]);
				return { status: 200, body: { lesson_plan_id: null } };
			});
			const { result } = await renderLessonAndUpdate();

			await act(async () => {
				await result.current.update.mutateAsync({
					id: PHILOSOPHY.id,
					changes: { lesson_plan_id: null },
				});
			});

			expect(result.current.detailed?.lesson_plan).toBeNull();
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
			expect(listRequests()).toHaveLength(1);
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
