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
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	lessonPlanPath,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { bindApiAuth } from "./client";
import {
	deleteLessonPlan,
	fetchAllLessonPlans,
	fetchLessonPlansPage,
	findCachedLessonPlan,
	type LessonPlanPage,
	useAllLessonPlans,
	useDeleteLessonPlan,
	useLessonPlans,
} from "./lesson-plans";
import { queryKeys } from "./query-keys";

const ACCESS_TOKEN = "access-token";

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

	describe("findCachedLessonPlan", () => {
		it("finds a plan in any loaded page of the list", async () => {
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
				expect(findCachedLessonPlan(queryClient, VARGAS_ERA.id)).toEqual(
					VARGAS_ERA,
				),
			);
		});

		it("finds nothing for a plan that is not in the list", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			await renderLessonPlans();

			expect(
				findCachedLessonPlan(queryClient, BRAZIL_EMPIRE.id),
			).toBeUndefined();
		});

		it("finds nothing when the list was never loaded", () => {
			expect(findCachedLessonPlan(queryClient, COLD_WAR.id)).toBeUndefined();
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
