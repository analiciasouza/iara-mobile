import {
	type InfiniteData,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
	queryParamsOf,
} from "@/test-support/fake-api";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	COLD_WAR_REFINED,
	ETHICS,
	lessonPlanFeedbackPath,
	lessonPlanPath,
	lessonPlanRefinePath,
	lessonPlansPage,
	lessonPlansPagePath,
	POSITIVE_FEEDBACK,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { bindApiAuth } from "./client";
import {
	createLessonPlan,
	deleteLessonPlan,
	fetchAllLessonPlans,
	fetchLessonPlan,
	fetchLessonPlansPage,
	type LessonPlan,
	type LessonPlanAnswers,
	type LessonPlanPage,
	refineLessonPlan,
	retryLessonPlan,
	saveLessonPlanFeedback,
	useAllLessonPlans,
	useCreateLessonPlan,
	useDeleteLessonPlan,
	useLessonPlan,
	useLessonPlans,
	useRefineLessonPlan,
	useRetryLessonPlan,
	useSaveLessonPlanFeedback,
} from "./lesson-plans";
import { queryKeys } from "./query-keys";

const ACCESS_TOKEN = "access-token";
const LESSON_PLANS_PATH = "/lesson-plans/";
const TODAY_WINDOW = {
	startsAfter: "2026-10-24T03:00:00.000Z",
	startsBefore: "2026-10-25T02:59:59.999Z",
};
const TODAY_SUMMARY = { lesson_plans: 1, lessons: 0, activities: 0 };
const ANSWERS: LessonPlanAnswers = {
	title: "A Célula Viva e suas Organelas",
	subject: "Biologia",
	grade: "1º ano Ensino Médio",
	topic: "Organelas celulares",
};
const CREATED_PLAN: LessonPlan = {
	...BRAZIL_EMPIRE,
	...ANSWERS,
	id: "dd000000-0000-4000-8000-0000000000aa",
};

function retryPath(planId: string): string {
	return `${lessonPlanPath(planId)}retry/`;
}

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

describe("lesson plans api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	function listRequests(page = 1) {
		return api.requestsTo("GET", lessonPlansPagePath(page));
	}

	function cachedList() {
		return queryClient.getQueryData<InfiniteData<LessonPlanPage>>(
			queryKeys.lessonPlansList,
		);
	}

	function loadedTitles(pages: LessonPlanPage[] | undefined) {
		return pages?.flatMap((page) => page.results.map(({ title }) => title));
	}

	// O TanStack Query só redesenha quem leu o campo que mudou: o hook de teste lê, a cada
	// desenho, tudo o que os testes conferem.
	function useListUnderTest() {
		const list = useLessonPlans();
		return {
			titles: loadedTitles(list.data?.pages),
			hasNextPage: list.hasNextPage,
			isSuccess: list.isSuccess,
			error: list.error,
			fetchNextPage: list.fetchNextPage,
		};
	}

	async function renderLessonPlans() {
		const rendered = await renderHook(useListUnderTest, {
			wrapper: providerOf(queryClient),
		});
		await waitFor(() => expect(rendered.result.current.isSuccess).toBe(true));
		return rendered;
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

	describe("fetchLessonPlansPage", () => {
		it("asks for the given page with the session token", async () => {
			api.on("GET", lessonPlansPagePath(2), () => ({
				status: 200,
				body: lessonPlansPage([ETHICS], { count: 21 }),
			}));

			const page = await fetchLessonPlansPage(2);

			expect(page).toEqual(lessonPlansPage([ETHICS], { count: 21 }));
			expect(listRequests(2)[0].authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
		});

		it("rejects with the error of the API", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			await expect(fetchLessonPlansPage(1)).rejects.toMatchObject({
				code: "FORBIDDEN",
			});
		});
	});

	describe("fetchAllLessonPlans", () => {
		it("gathers the plans of every page, in the order of the API", async () => {
			api.on("GET", lessonPlansPagePath(1), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR, ETHICS], { count: 3, nextPage: 2 }),
			}));
			api.on("GET", lessonPlansPagePath(2), () => ({
				status: 200,
				body: lessonPlansPage([VARGAS_ERA], { count: 3 }),
			}));

			await expect(fetchAllLessonPlans()).resolves.toEqual([
				COLD_WAR,
				ETHICS,
				VARGAS_ERA,
			]);
		});

		it("rejects with the error of the API", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			await expect(fetchAllLessonPlans()).rejects.toMatchObject({
				code: "FORBIDDEN",
			});
		});
	});

	describe("useAllLessonPlans", () => {
		it("loads every page under a key of its own, apart from the paginated list", async () => {
			api.on("GET", lessonPlansPagePath(1), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR], { count: 2, nextPage: 2 }),
			}));
			api.on("GET", lessonPlansPagePath(2), () => ({
				status: 200,
				body: lessonPlansPage([VARGAS_ERA], { count: 2 }),
			}));

			const { result } = await renderHook(() => useAllLessonPlans(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([COLD_WAR, VARGAS_ERA]);
			expect(queryClient.getQueryData(queryKeys.lessonPlansAll)).toEqual([
				COLD_WAR,
				VARGAS_ERA,
			]);
			expect(cachedList()).toBeUndefined();
		});

		it("exposes the error of a failed request", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useAllLessonPlans(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "FORBIDDEN" });
		});

		it("is fetched again when a plan is deleted", async () => {
			serveLessonPlans(api, [COLD_WAR, ETHICS]);
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => {
				serveLessonPlans(api, [ETHICS]);
				return { status: 204 };
			});
			const { result } = await renderHook(
				() => ({ plans: useAllLessonPlans(), deletion: useDeleteLessonPlan() }),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.plans.isSuccess).toBe(true));

			await act(async () => {
				result.current.deletion.mutate(COLD_WAR.id);
			});

			await waitFor(() => expect(result.current.plans.data).toEqual([ETHICS]));
		});
	});

	describe("deleteLessonPlan", () => {
		it("sends the DELETE of the plan and resolves without a value", async () => {
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => ({ status: 204 }));

			await expect(deleteLessonPlan(COLD_WAR.id)).resolves.toBeUndefined();
			expect(
				api.requestsTo("DELETE", lessonPlanPath(COLD_WAR.id)),
			).toHaveLength(1);
		});

		it("rejects when the plan does not exist", async () => {
			api.on("DELETE", lessonPlanPath("missing"), () =>
				errorResponse(404, "NOT_FOUND", "Plano não encontrado."),
			);

			await expect(deleteLessonPlan("missing")).rejects.toMatchObject({
				code: "NOT_FOUND",
			});
		});
	});

	describe("useLessonPlans", () => {
		it("loads only the first page, under the list key", async () => {
			api.on("GET", lessonPlansPagePath(), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR, ETHICS], { count: 3, nextPage: 2 }),
			}));

			const { result } = await renderLessonPlans();

			expect(result.current.titles).toEqual([COLD_WAR.title, ETHICS.title]);
			expect(result.current.hasNextPage).toBe(true);
			expect(listRequests(2)).toHaveLength(0);
			expect(cachedList()?.pages).toHaveLength(1);
		});

		it("adds the next page when asked, keeping the order of the API", async () => {
			api.on("GET", lessonPlansPagePath(1), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR], { count: 2, nextPage: 2 }),
			}));
			api.on("GET", lessonPlansPagePath(2), () => ({
				status: 200,
				body: lessonPlansPage([VARGAS_ERA], { count: 2 }),
			}));
			const { result } = await renderLessonPlans();

			await act(async () => {
				void result.current.fetchNextPage();
			});

			await waitFor(() =>
				expect(result.current.titles).toEqual([
					COLD_WAR.title,
					VARGAS_ERA.title,
				]),
			);
			expect(result.current.hasNextPage).toBe(false);
		});

		it("has no next page when the API says this is the last one", async () => {
			serveLessonPlans(api);

			const { result } = await renderLessonPlans();

			expect(result.current.hasNextPage).toBe(false);
		});

		it("stops at an empty page even when the response still points to a next one", async () => {
			api.on("GET", lessonPlansPagePath(), () => ({
				status: 200,
				body: lessonPlansPage([], { count: 0, nextPage: 2 }),
			}));

			const { result } = await renderLessonPlans();

			expect(result.current.hasNextPage).toBe(false);
		});

		it("exposes the error of a failed list", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(useListUnderTest, {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() =>
				expect(result.current.error).toMatchObject({ code: "FORBIDDEN" }),
			);
		});
	});

	describe("filtered list", () => {
		// O backend de mentira filtra como o real: parte do título e disciplina inteira, sem
		// diferenciar maiúsculas.
		function serveFilteredPlans(plans: LessonPlan[]) {
			api.onAnyQuery("GET", "/lesson-plans/", (request) => {
				const { search = "", subject = "" } = queryParamsOf(request);
				const matching = plans.filter(
					(plan) =>
						plan.title.toLowerCase().includes(search.toLowerCase()) &&
						(subject === "" ||
							plan.subject.toLowerCase() === subject.toLowerCase()),
				);
				return { status: 200, body: lessonPlansPage(matching) };
			});
		}

		function sentQueries() {
			return api.requestsToAnyQuery("GET", "/lesson-plans/").map(queryParamsOf);
		}

		it("sends the search and the subject to the API, with the page", async () => {
			serveFilteredPlans([COLD_WAR]);

			await fetchLessonPlansPage(2, { search: "guerra", subject: "História" });

			expect(sentQueries()).toEqual([
				{ page: "2", search: "guerra", subject: "História" },
			]);
		});

		it("does not send an empty or blank search, nor an empty subject", async () => {
			serveFilteredPlans([COLD_WAR]);

			await fetchLessonPlansPage(1, { search: "   ", subject: "" });

			expect(sentQueries()).toEqual([{ page: "1" }]);
		});

		it("sends the search without the spaces around it", async () => {
			serveFilteredPlans([COLD_WAR]);

			await fetchLessonPlansPage(1, { search: "  guerra " });

			expect(sentQueries()).toEqual([{ page: "1", search: "guerra" }]);
		});

		it("shows what the API found, under a key of its own inside the list key", async () => {
			serveFilteredPlans([COLD_WAR, ETHICS, VARGAS_ERA]);

			const { result } = await renderHook(
				() => useLessonPlans({ subject: "História" }),
				{ wrapper: providerOf(queryClient) },
			);

			await waitFor(() =>
				expect(
					result.current.data?.pages.flatMap((page) => page.results),
				).toEqual([VARGAS_ERA]),
			);
			expect(
				queryClient.getQueryData(
					queryKeys.lessonPlansListWith({ subject: "História" }),
				),
			).toBeDefined();
			expect(cachedList()).toBeUndefined();
		});

		it("keeps the previous plans on the screen while a new filter is on its way", async () => {
			serveFilteredPlans([COLD_WAR, VARGAS_ERA]);
			const searchGate = deferred<FakeApiResponse>();
			const { result, rerender } = await renderHook(
				({ search }: { search: string }) => useLessonPlans({ search }),
				{
					wrapper: providerOf(queryClient),
					initialProps: { search: "" },
				},
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			api.onAnyQuery("GET", "/lesson-plans/", () => searchGate.promise);

			await rerender({ search: "guerra" });

			expect(
				result.current.data?.pages.flatMap((page) => page.results),
			).toEqual([COLD_WAR, VARGAS_ERA]);
			expect(result.current.isPlaceholderData).toBe(true);
			await act(async () =>
				searchGate.resolve({
					status: 200,
					body: lessonPlansPage([COLD_WAR]),
				}),
			);
			await waitFor(() =>
				expect(
					result.current.data?.pages.flatMap((page) => page.results),
				).toEqual([COLD_WAR]),
			);
		});
	});

	describe("fetchLessonPlan", () => {
		it("asks for the plan by its id with the session token", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));

			await expect(fetchLessonPlan(COLD_WAR.id)).resolves.toEqual(COLD_WAR);
			expect(
				api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))[0].authorization,
			).toBe(`Bearer ${ACCESS_TOKEN}`);
		});

		it("rejects when the plan does not exist", async () => {
			api.on("GET", lessonPlanPath("missing"), () =>
				errorResponse(404, "NOT_FOUND", "Plano não encontrado."),
			);

			await expect(fetchLessonPlan("missing")).rejects.toMatchObject({
				code: "NOT_FOUND",
			});
		});
	});

	describe("createLessonPlan", () => {
		it("sends only the four answers and resolves with the plan accepted in PENDING", async () => {
			api.on("POST", LESSON_PLANS_PATH, () => ({
				status: 202,
				body: CREATED_PLAN,
			}));
			const answersWithExtras = {
				...ANSWERS,
				duration_minutes: 90,
				notes: "não enviar",
			};

			await expect(createLessonPlan(answersWithExtras)).resolves.toEqual(
				CREATED_PLAN,
			);
			expect(api.requestsTo("POST", LESSON_PLANS_PATH)[0].body).toEqual(
				ANSWERS,
			);
		});

		it("rejects with the VALIDATION details of the API", async () => {
			api.on("POST", LESSON_PLANS_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					title: ["Informe o título."],
				}),
			);

			await expect(createLessonPlan(ANSWERS)).rejects.toMatchObject({
				code: "VALIDATION",
				details: { title: ["Informe o título."] },
			});
		});
	});

	describe("retryLessonPlan", () => {
		it("sends the retry of the plan, without a body, and resolves with the plan in PENDING", async () => {
			const retried = { ...VARGAS_ERA, status: "PENDING", error_message: "" };
			api.on("POST", retryPath(VARGAS_ERA.id), () => ({
				status: 200,
				body: retried,
			}));

			await expect(retryLessonPlan(VARGAS_ERA.id)).resolves.toEqual(retried);
			expect(api.requestsTo("POST", retryPath(VARGAS_ERA.id))[0].body).toBe(
				undefined,
			);
		});
	});

	describe("useCreateLessonPlan", () => {
		async function renderListAndCreation() {
			const rendered = await renderHook(
				() => ({
					list: useListUnderTest(),
					all: useAllLessonPlans(),
					creation: useCreateLessonPlan(),
				}),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => {
				expect(rendered.result.current.list.isSuccess).toBe(true);
				expect(rendered.result.current.all.isSuccess).toBe(true);
			});
			return rendered;
		}

		it("marks the daily summary as outdated after creating a plan", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("POST", LESSON_PLANS_PATH, () => ({
				status: 202,
				body: CREATED_PLAN,
			}));
			queryClient.setQueryData(
				queryKeys.dailySummary(TODAY_WINDOW),
				TODAY_SUMMARY,
			);
			const { result } = await renderListAndCreation();

			await act(async () => {
				await result.current.creation.mutateAsync(ANSWERS);
			});

			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY_WINDOW))
					?.isInvalidated,
			).toBe(true);
		});

		it("caches the created plan for its detail and shows it in the lists", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("POST", LESSON_PLANS_PATH, () => {
				serveLessonPlans(api, [CREATED_PLAN, COLD_WAR]);
				return { status: 202, body: CREATED_PLAN };
			});
			const { result } = await renderListAndCreation();

			await act(async () => {
				result.current.creation.mutate(ANSWERS);
			});

			await waitFor(() =>
				expect(result.current.list.titles).toEqual([
					CREATED_PLAN.title,
					COLD_WAR.title,
				]),
			);
			await waitFor(() =>
				expect(result.current.all.data).toEqual([CREATED_PLAN, COLD_WAR]),
			);
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(CREATED_PLAN.id)),
			).toEqual(CREATED_PLAN);
			expect(
				queryClient.getQueryState(queryKeys.lessonPlan(CREATED_PLAN.id))
					?.isInvalidated,
			).toBe(false);
		});

		it("exposes the error and never sends the plan again by itself", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("POST", LESSON_PLANS_PATH, () =>
				errorResponse(429, "RATE_LIMITED", "Limite diário atingido."),
			);
			const { result } = await renderListAndCreation();

			await act(async () => {
				result.current.creation.mutate(ANSWERS);
			});

			await waitFor(() =>
				expect(result.current.creation.error).toMatchObject({
					code: "RATE_LIMITED",
				}),
			);
			expect(api.requestsTo("POST", LESSON_PLANS_PATH)).toHaveLength(1);
			expect(listRequests()).toHaveLength(2);
		});
	});

	describe("useLessonPlan", () => {
		it("fetches the plan from the API under its detail key", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));

			const { result } = await renderHook(() => useLessonPlan(COLD_WAR.id), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.data).toEqual(COLD_WAR));
			expect(result.current.isTakingTooLong).toBe(false);
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(COLD_WAR.id)),
			).toEqual(COLD_WAR);
		});
	});

	describe("useRetryLessonPlan", () => {
		const RETRIED_PLAN: LessonPlan = {
			...VARGAS_ERA,
			status: "PENDING",
			error_message: "",
		};

		it("caches the plan again in PENDING and updates the lists", async () => {
			serveLessonPlans(api, [VARGAS_ERA]);
			api.on("POST", retryPath(VARGAS_ERA.id), () => {
				serveLessonPlans(api, [RETRIED_PLAN]);
				return { status: 200, body: RETRIED_PLAN };
			});
			queryClient.setQueryData(queryKeys.lessonPlan(VARGAS_ERA.id), VARGAS_ERA);
			const { result } = await renderHook(
				() => ({ list: useListUnderTest(), retry: useRetryLessonPlan() }),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

			await act(async () => {
				result.current.retry.mutate(VARGAS_ERA.id);
			});

			await waitFor(() => expect(result.current.retry.isSuccess).toBe(true));
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(VARGAS_ERA.id)),
			).toEqual(RETRIED_PLAN);
			await waitFor(() => expect(listRequests()).toHaveLength(2));
		});

		it("exposes the error and keeps the cached plan", async () => {
			api.on("POST", retryPath(VARGAS_ERA.id), () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);
			queryClient.setQueryData(queryKeys.lessonPlan(VARGAS_ERA.id), VARGAS_ERA);
			const { result } = await renderHook(() => useRetryLessonPlan(), {
				wrapper: providerOf(queryClient),
			});

			await act(async () => {
				result.current.mutate(VARGAS_ERA.id);
			});

			await waitFor(() =>
				expect(result.current.error).toMatchObject({ code: "INTERNAL_ERROR" }),
			);
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(VARGAS_ERA.id)),
			).toEqual(VARGAS_ERA);
		});
	});

	describe("saveLessonPlanFeedback", () => {
		it("sends the rating and the comment by PUT and returns the rating", async () => {
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () => ({
				status: 200,
				body: POSITIVE_FEEDBACK,
			}));

			await expect(
				saveLessonPlanFeedback({
					id: COLD_WAR.id,
					rating: "POSITIVE",
					comment: POSITIVE_FEEDBACK.comment,
				}),
			).resolves.toEqual(POSITIVE_FEEDBACK);
			expect(
				api.requestsTo("PUT", lessonPlanFeedbackPath(COLD_WAR.id))[0].body,
			).toEqual({ rating: "POSITIVE", comment: POSITIVE_FEEDBACK.comment });
		});

		it("leaves an empty comment out of the body", async () => {
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () => ({
				status: 200,
				body: { ...POSITIVE_FEEDBACK, comment: "" },
			}));

			await saveLessonPlanFeedback({
				id: COLD_WAR.id,
				rating: "NEGATIVE",
				comment: "",
			});

			expect(
				api.requestsTo("PUT", lessonPlanFeedbackPath(COLD_WAR.id))[0].body,
			).toEqual({ rating: "NEGATIVE" });
		});
	});

	describe("refineLessonPlan", () => {
		it("sends only the instructions and returns the new plan", async () => {
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () => ({
				status: 202,
				body: COLD_WAR_REFINED,
			}));

			await expect(
				refineLessonPlan({ id: COLD_WAR.id, instructions: "Mais prática." }),
			).resolves.toEqual(COLD_WAR_REFINED);
			expect(
				api.requestsTo("POST", lessonPlanRefinePath(COLD_WAR.id))[0].body,
			).toEqual({ instructions: "Mais prática." });
		});
	});

	describe("useSaveLessonPlanFeedback", () => {
		const ANSWERS_OF_THE_FORM = {
			id: COLD_WAR.id,
			rating: "POSITIVE",
			comment: POSITIVE_FEEDBACK.comment,
		} as const;

		function cachedPlan() {
			return queryClient.getQueryData<LessonPlan>(
				queryKeys.lessonPlan(COLD_WAR.id),
			);
		}

		function serveSavedFeedback() {
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () => ({
				status: 200,
				body: POSITIVE_FEEDBACK,
			}));
		}

		function useSaveUnderTest() {
			const save = useSaveLessonPlanFeedback();
			return {
				isSuccess: save.isSuccess,
				error: save.error,
				mutate: save.mutate,
			};
		}

		it("merges the answer into the cached plan, without asking for the plan again", async () => {
			serveSavedFeedback();
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			const { result } = await renderHook(useSaveUnderTest, {
				wrapper: providerOf(queryClient),
			});

			await act(async () => {
				result.current.mutate(ANSWERS_OF_THE_FORM);
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(cachedPlan()).toEqual({
				...COLD_WAR,
				feedback: POSITIVE_FEEDBACK,
			});
			expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
				0,
			);
		});

		it("adds nothing to the cache when the plan is not there", async () => {
			serveSavedFeedback();
			const { result } = await renderHook(useSaveUnderTest, {
				wrapper: providerOf(queryClient),
			});

			await act(async () => {
				result.current.mutate(ANSWERS_OF_THE_FORM);
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(cachedPlan()).toBeUndefined();
		});

		it("updates the lists, which carry the rating of each plan", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			serveSavedFeedback();
			const { result } = await renderHook(
				() => ({ list: useListUnderTest(), save: useSaveUnderTest() }),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

			await act(async () => {
				result.current.save.mutate(ANSWERS_OF_THE_FORM);
			});

			await waitFor(() => expect(listRequests()).toHaveLength(2));
		});

		it("does not let a search that left before the save bring the old rating back", async () => {
			const staleSearch = deferred<FakeApiResponse>();
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => staleSearch.promise);
			serveSavedFeedback();
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			const { result } = await renderHook(useSaveUnderTest, {
				wrapper: providerOf(queryClient),
			});
			void queryClient
				.fetchQuery({
					queryKey: queryKeys.lessonPlan(COLD_WAR.id),
					queryFn: () => fetchLessonPlan(COLD_WAR.id),
				})
				.catch(() => undefined);
			await waitFor(() =>
				expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
					1,
				),
			);

			await act(async () => {
				result.current.mutate(ANSWERS_OF_THE_FORM);
			});
			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			await act(async () =>
				staleSearch.resolve({ status: 200, body: COLD_WAR }),
			);

			expect(cachedPlan()?.feedback).toEqual(POSITIVE_FEEDBACK);
		});

		it("asks for the plan again when the API refuses it for its status", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: BRAZIL_EMPIRE,
			}));
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					status: ["O plano precisa estar concluído."],
				}),
			);
			const { result } = await renderHook(
				() => ({
					plan: useLessonPlan(COLD_WAR.id).data,
					save: useSaveUnderTest(),
				}),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.plan).toEqual(BRAZIL_EMPIRE));

			await act(async () => {
				result.current.save.mutate(ANSWERS_OF_THE_FORM);
			});

			await waitFor(() =>
				expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
					2,
				),
			);
		});

		it("does not ask for the plan again on any other error", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					comment: ["Comentário inválido."],
				}),
			);
			const { result } = await renderHook(
				() => ({
					plan: useLessonPlan(COLD_WAR.id).data,
					save: useSaveUnderTest(),
				}),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.plan).toEqual(COLD_WAR));

			await act(async () => {
				result.current.save.mutate(ANSWERS_OF_THE_FORM);
			});

			await waitFor(() =>
				expect(result.current.save.error).toMatchObject({ code: "VALIDATION" }),
			);
			expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
				1,
			);
		});
	});

	describe("useRefineLessonPlan", () => {
		function serveRefinement() {
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () => ({
				status: 202,
				body: COLD_WAR_REFINED,
			}));
		}

		it("caches the new plan, keeps the original and updates the lists and the summary", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			serveRefinement();
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			queryClient.setQueryData(
				queryKeys.dailySummary(TODAY_WINDOW),
				TODAY_SUMMARY,
			);
			const { result } = await renderHook(
				() => ({ list: useListUnderTest(), refine: useRefineLessonPlan() }),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.list.isSuccess).toBe(true));

			await act(async () => {
				result.current.refine.mutate({
					id: COLD_WAR.id,
					instructions: "Mais prática.",
				});
			});

			await waitFor(() => expect(result.current.refine.isSuccess).toBe(true));
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(COLD_WAR_REFINED.id)),
			).toEqual(COLD_WAR_REFINED);
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(COLD_WAR.id)),
			).toEqual(COLD_WAR);
			await waitFor(() => expect(listRequests()).toHaveLength(2));
			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY_WINDOW))
					?.isInvalidated,
			).toBe(true);
		});

		it("asks for the original again when the API refuses it for its status", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					status: ["O plano precisa estar concluído."],
				}),
			);
			const { result } = await renderHook(
				() => ({
					plan: useLessonPlan(COLD_WAR.id).data,
					refine: useRefineLessonPlan(),
				}),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() => expect(result.current.plan).toEqual(COLD_WAR));

			await act(async () => {
				result.current.refine.mutate({
					id: COLD_WAR.id,
					instructions: "Mais prática.",
				});
			});

			await waitFor(() =>
				expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
					2,
				),
			);
		});

		it("exposes the daily limit error, without sending again", async () => {
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () =>
				errorResponse(429, "RATE_LIMITED", "Limite atingido."),
			);
			const { result } = await renderHook(() => useRefineLessonPlan(), {
				wrapper: providerOf(queryClient),
			});

			await act(async () => {
				result.current.mutate({
					id: COLD_WAR.id,
					instructions: "Mais prática.",
				});
			});

			await waitFor(() =>
				expect(result.current.error).toMatchObject({ code: "RATE_LIMITED" }),
			);
			expect(
				api.requestsTo("POST", lessonPlanRefinePath(COLD_WAR.id)),
			).toHaveLength(1);
		});
	});

	describe("useDeleteLessonPlan", () => {
		async function renderListAndDelete() {
			const rendered = await renderHook(
				() => ({ list: useListUnderTest(), deletion: useDeleteLessonPlan() }),
				{ wrapper: providerOf(queryClient) },
			);
			await waitFor(() =>
				expect(rendered.result.current.list.isSuccess).toBe(true),
			);
			return rendered;
		}

		it("marks the daily summary as outdated after deleting a plan", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => ({ status: 204 }));
			queryClient.setQueryData(
				queryKeys.dailySummary(TODAY_WINDOW),
				TODAY_SUMMARY,
			);
			const { result } = await renderListAndDelete();

			await act(async () => {
				await result.current.deletion.mutateAsync(COLD_WAR.id);
			});

			expect(
				queryClient.getQueryState(queryKeys.dailySummary(TODAY_WINDOW))
					?.isInvalidated,
			).toBe(true);
		});

		it("deletes the plan and fetches the list again, without it", async () => {
			serveLessonPlans(api, [COLD_WAR, ETHICS]);
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => {
				serveLessonPlans(api, [ETHICS]);
				return { status: 204 };
			});
			const { result } = await renderListAndDelete();

			await act(async () => {
				result.current.deletion.mutate(COLD_WAR.id);
			});

			await waitFor(() =>
				expect(result.current.list.titles).toEqual([ETHICS.title]),
			);
			expect(listRequests()).toHaveLength(2);
		});

		it("marks the detail of the deleted plan as outdated too", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => ({ status: 204 }));
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			const { result } = await renderListAndDelete();

			await act(async () => {
				result.current.deletion.mutate(COLD_WAR.id);
			});

			await waitFor(() =>
				expect(
					queryClient.getQueryState(queryKeys.lessonPlan(COLD_WAR.id))
						?.isInvalidated,
				).toBe(true),
			);
			await waitFor(() => expect(result.current.deletion.isSuccess).toBe(true));
		});

		it("keeps the list as it was when the deletion fails", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);
			const { result } = await renderListAndDelete();

			await act(async () => {
				result.current.deletion.mutate(COLD_WAR.id);
			});

			await waitFor(() =>
				expect(result.current.deletion.error).toMatchObject({
					code: "INTERNAL_ERROR",
				}),
			);
			expect(listRequests()).toHaveLength(1);
			expect(result.current.list.titles).toEqual([COLD_WAR.title]);
		});
	});
});
