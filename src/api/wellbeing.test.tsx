import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { persistQueryClientSave } from "@tanstack/react-query-persist-client";
import { renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	queryClient as appQueryClient,
	queryPersistOptions,
} from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	BALANCE,
	BODY_AND_MIND,
	BREATHE,
	categoryPagePath,
	MENTAL_HEALTH,
	modulePath,
	pagePath,
	SLEEP_WELL,
	serveWellbeing,
} from "@/test-support/wellbeing-fixtures";

import { bindApiAuth } from "./client";
import { queryKeys } from "./query-keys";
import {
	fetchWellbeingCategories,
	fetchWellbeingModule,
	fetchWellbeingModules,
	useWellbeingCategories,
	useWellbeingModule,
	useWellbeingModules,
} from "./wellbeing";

const ACCESS_TOKEN = "access-token";
const NEXT_PAGE_URL =
	"http://192.168.0.10:8000/api/v1/wellbeing/modules/?page=2";
const PERSISTED_CACHE_KEY = "iara-query-cache";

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

describe("wellbeing api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	beforeEach(() => {
		api = installFakeApi();
		queryClient = newQueryClient();
		unbindAuth = bindApiAuth({
			getAccessToken: () => ACCESS_TOKEN,
			onUnauthorized: async () => false,
		});
	});

	afterEach(async () => {
		unbindAuth();
		queryClient.clear();
		appQueryClient.clear();
		await AsyncStorage.clear();
	});

	describe("fetchWellbeingModules", () => {
		it("asks for the first page with the session token", async () => {
			serveWellbeing(api);

			const modules = await fetchWellbeingModules();

			expect(modules).toEqual([BREATHE, BODY_AND_MIND, SLEEP_WELL]);
			expect(api.requestsTo("GET", pagePath("modules"))).toHaveLength(1);
			expect(api.requestsTo("GET", pagePath("modules"))[0].authorization).toBe(
				`Bearer ${ACCESS_TOKEN}`,
			);
		});

		it("follows every page and keeps the order of the API", async () => {
			api.on("GET", pagePath("modules", 1), () => ({
				status: 200,
				body: { count: 3, next: NEXT_PAGE_URL, results: [BREATHE] },
			}));
			api.on("GET", pagePath("modules", 2), () => ({
				status: 200,
				body: { count: 3, next: NEXT_PAGE_URL, results: [BODY_AND_MIND] },
			}));
			api.on("GET", pagePath("modules", 3), () => ({
				status: 200,
				body: { count: 3, next: null, results: [SLEEP_WELL] },
			}));

			await expect(fetchWellbeingModules()).resolves.toEqual([
				BREATHE,
				BODY_AND_MIND,
				SLEEP_WELL,
			]);
			expect(api.requestsTo("GET", pagePath("modules", 3))).toHaveLength(1);
		});

		it("stops at a page without `next` in the response", async () => {
			api.on("GET", pagePath("modules"), () => ({
				status: 200,
				body: { count: 1, results: [BREATHE] },
			}));

			await expect(fetchWellbeingModules()).resolves.toEqual([BREATHE]);
		});

		it("stops at an empty page even when the response still points to a next one", async () => {
			api.on("GET", pagePath("modules", 1), () => ({
				status: 200,
				body: { count: 1, next: NEXT_PAGE_URL, results: [BREATHE] },
			}));
			api.on("GET", pagePath("modules", 2), () => ({
				status: 200,
				body: { count: 1, next: NEXT_PAGE_URL, results: [] },
			}));

			await expect(fetchWellbeingModules()).resolves.toEqual([BREATHE]);
		});

		it("asks only for the modules of the category when one is given", async () => {
			serveWellbeing(api);

			await expect(fetchWellbeingModules(BALANCE.id)).resolves.toEqual([
				BODY_AND_MIND,
			]);
			expect(api.requestsTo("GET", categoryPagePath(BALANCE.id))).toHaveLength(
				1,
			);
			expect(api.requestsTo("GET", pagePath("modules"))).toHaveLength(0);
		});

		it("follows every page of a category", async () => {
			api.on("GET", categoryPagePath(MENTAL_HEALTH.id, 1), () => ({
				status: 200,
				body: {
					count: 2,
					next: `http://192.168.0.10:8000/api/v1${categoryPagePath(MENTAL_HEALTH.id, 2)}`,
					results: [BREATHE],
				},
			}));
			api.on("GET", categoryPagePath(MENTAL_HEALTH.id, 2), () => ({
				status: 200,
				body: { count: 2, next: null, results: [SLEEP_WELL] },
			}));

			await expect(fetchWellbeingModules(MENTAL_HEALTH.id)).resolves.toEqual([
				BREATHE,
				SLEEP_WELL,
			]);
		});

		it("sends no category for all the modules", async () => {
			serveWellbeing(api);

			await fetchWellbeingModules(null);

			expect(api.requestsTo("GET", pagePath("modules"))).toHaveLength(1);
		});

		it("is empty when the backend has no published module", async () => {
			serveWellbeing(api, { modules: [] });

			await expect(fetchWellbeingModules()).resolves.toEqual([]);
		});

		it("rejects with the error of the page that failed", async () => {
			api.on("GET", pagePath("modules", 1), () => ({
				status: 200,
				body: { count: 2, next: NEXT_PAGE_URL, results: [BREATHE] },
			}));
			api.on("GET", pagePath("modules", 2), () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);

			await expect(fetchWellbeingModules()).rejects.toMatchObject({
				code: "INTERNAL_ERROR",
			});
		});
	});

	describe("fetchWellbeingCategories", () => {
		it("follows every page of categories", async () => {
			api.on("GET", pagePath("categories", 1), () => ({
				status: 200,
				body: { count: 2, next: NEXT_PAGE_URL, results: [MENTAL_HEALTH] },
			}));
			api.on("GET", pagePath("categories", 2), () => ({
				status: 200,
				body: { count: 2, next: null, results: [BALANCE] },
			}));

			await expect(fetchWellbeingCategories()).resolves.toEqual([
				MENTAL_HEALTH,
				BALANCE,
			]);
		});
	});

	describe("fetchWellbeingModule", () => {
		it("asks for the module by its id", async () => {
			serveWellbeing(api);

			await expect(fetchWellbeingModule(BREATHE.id)).resolves.toEqual(BREATHE);
			expect(api.requestsTo("GET", modulePath(BREATHE.id))).toHaveLength(1);
		});

		it("rejects when the module does not exist", async () => {
			api.on("GET", modulePath("missing"), () =>
				errorResponse(404, "NOT_FOUND", "Módulo não encontrado."),
			);

			await expect(fetchWellbeingModule("missing")).rejects.toMatchObject({
				code: "NOT_FOUND",
			});
		});
	});

	describe("hooks", () => {
		it("caches the categories under the categories key", async () => {
			serveWellbeing(api);

			const { result } = await renderHook(() => useWellbeingCategories(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([MENTAL_HEALTH, BALANCE]);
			expect(queryClient.getQueryData(queryKeys.wellbeingCategories)).toEqual([
				MENTAL_HEALTH,
				BALANCE,
			]);
		});

		it("caches all the modules under the key without category", async () => {
			serveWellbeing(api);

			const { result } = await renderHook(() => useWellbeingModules(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(
				queryClient.getQueryData(queryKeys.wellbeingModulesList(null)),
			).toEqual([BREATHE, BODY_AND_MIND, SLEEP_WELL]);
		});

		it("caches the modules of a category under its own key", async () => {
			serveWellbeing(api);

			const { result } = await renderHook(
				() => useWellbeingModules(BALANCE.id),
				{ wrapper: providerOf(queryClient) },
			);

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual([BODY_AND_MIND]);
			expect(
				queryClient.getQueryData(queryKeys.wellbeingModulesList(BALANCE.id)),
			).toEqual([BODY_AND_MIND]);
			expect(
				queryClient.getQueryData(queryKeys.wellbeingModulesList(null)),
			).toBeUndefined();
		});

		it("keeps the previous category while the next one loads", async () => {
			serveWellbeing(api);
			const categoryGate = deferred<FakeApiResponse>();
			api.on("GET", categoryPagePath(BALANCE.id), () => categoryGate.promise);
			const { result, rerender } = await renderHook(
				({ categoryId }: { categoryId: string | null }) =>
					useWellbeingModules(categoryId),
				{
					wrapper: providerOf(queryClient),
					initialProps: { categoryId: null },
				},
			);
			await waitFor(() => expect(result.current.isSuccess).toBe(true));

			await rerender({ categoryId: BALANCE.id });

			expect(result.current.isPlaceholderData).toBe(true);
			expect(result.current.data).toEqual([BREATHE, BODY_AND_MIND, SLEEP_WELL]);
			categoryGate.resolve({
				status: 200,
				body: { count: 1, next: null, results: [BODY_AND_MIND] },
			});
			await waitFor(() => expect(result.current.data).toEqual([BODY_AND_MIND]));
			expect(result.current.isPlaceholderData).toBe(false);
		});

		it("exposes the error of a failed list", async () => {
			api.on("GET", pagePath("modules"), () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);

			const { result } = await renderHook(() => useWellbeingModules(), {
				wrapper: providerOf(queryClient),
			});

			await waitFor(() => expect(result.current.isError).toBe(true));
			expect(result.current.error).toMatchObject({ code: "FORBIDDEN" });
		});

		it("fetches the module and caches it under its own key", async () => {
			serveWellbeing(api);
			// A resposta fica retida: sem isso, sob carga, a busca termina antes da primeira asserção.
			const moduleGate = deferred<FakeApiResponse>();
			api.on("GET", modulePath(BODY_AND_MIND.id), () => moduleGate.promise);

			const { result } = await renderHook(
				() => useWellbeingModule(BODY_AND_MIND.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toBeUndefined();
			moduleGate.resolve({ status: 200, body: BODY_AND_MIND });
			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.data).toEqual(BODY_AND_MIND);
			expect(
				queryClient.getQueryData(queryKeys.wellbeingModule(BODY_AND_MIND.id)),
			).toEqual(BODY_AND_MIND);
		});

		it("opens the module straight from the cached list, without a request", async () => {
			serveWellbeing(api);
			queryClient.setQueryDefaults(queryKeys.wellbeingModules, {
				staleTime: Number.POSITIVE_INFINITY,
			});
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [
				BREATHE,
				BODY_AND_MIND,
			]);

			const { result } = await renderHook(
				() => useWellbeingModule(BODY_AND_MIND.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toEqual(BODY_AND_MIND);
			expect(api.requestsTo("GET", modulePath(BODY_AND_MIND.id))).toHaveLength(
				0,
			);
		});

		it("fetches the module when the cached list does not have it", async () => {
			serveWellbeing(api);
			// A resposta fica retida: sem isso, sob carga, a busca termina antes da primeira asserção.
			const moduleGate = deferred<FakeApiResponse>();
			api.on("GET", modulePath(SLEEP_WELL.id), () => moduleGate.promise);
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [BREATHE]);

			const { result } = await renderHook(
				() => useWellbeingModule(SLEEP_WELL.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toBeUndefined();
			moduleGate.resolve({ status: 200, body: SLEEP_WELL });
			await waitFor(() => expect(result.current.data).toEqual(SLEEP_WELL));
		});

		it("opens the module from the list of a category too", async () => {
			serveWellbeing(api);
			queryClient.setQueryDefaults(queryKeys.wellbeingModules, {
				staleTime: Number.POSITIVE_INFINITY,
			});
			queryClient.setQueryData(queryKeys.wellbeingModulesList(BALANCE.id), [
				BODY_AND_MIND,
			]);

			const { result } = await renderHook(
				() => useWellbeingModule(BODY_AND_MIND.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toEqual(BODY_AND_MIND);
			expect(api.requestsTo("GET", modulePath(BODY_AND_MIND.id))).toHaveLength(
				0,
			);
		});

		it("opens the module from the newest list that has it", async () => {
			const renamed = { ...BODY_AND_MIND, title: "Corpo e mente em paz" };
			serveWellbeing(api);
			queryClient.setQueryDefaults(queryKeys.wellbeingModules, {
				staleTime: Number.POSITIVE_INFINITY,
			});
			queryClient.setQueryData(
				queryKeys.wellbeingModulesList(null),
				[BREATHE, BODY_AND_MIND],
				{ updatedAt: Date.now() - 1000 },
			);
			queryClient.setQueryData(queryKeys.wellbeingModulesList(BALANCE.id), [
				renamed,
			]);

			const { result } = await renderHook(
				() => useWellbeingModule(BODY_AND_MIND.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toEqual(renamed);
		});

		it("refreshes a module taken from a list that is already old", async () => {
			const updated = { ...BREATHE, title: "Respire fundo" };
			serveWellbeing(api, { modules: [updated] });
			// A resposta fica retida, para o dado da lista ser observado antes da nova busca terminar.
			const moduleGate = deferred<FakeApiResponse>();
			api.on("GET", modulePath(BREATHE.id), () => moduleGate.promise);
			queryClient.setQueryData(
				queryKeys.wellbeingModulesList(null),
				[BREATHE],
				{
					updatedAt: Date.now() - 60 * 60 * 1000,
				},
			);

			const { result } = await renderHook(
				() => useWellbeingModule(BREATHE.id),
				{ wrapper: providerOf(queryClient) },
			);

			expect(result.current.data).toEqual(BREATHE);
			moduleGate.resolve({ status: 200, body: updated });
			await waitFor(() => expect(result.current.data).toEqual(updated));
		});
	});

	describe("persisted cache", () => {
		it("saves the lists and the module to the device, to open without network", async () => {
			serveWellbeing(api);
			const wrapper = providerOf(appQueryClient);
			const lists = await renderHook(
				() => ({
					categories: useWellbeingCategories(),
					modules: useWellbeingModules(),
					module: useWellbeingModule(SLEEP_WELL.id),
				}),
				{ wrapper },
			);
			await waitFor(() =>
				expect(
					lists.result.current.categories.isSuccess &&
						lists.result.current.modules.isSuccess &&
						lists.result.current.module.isSuccess,
				).toBe(true),
			);

			await persistQueryClientSave({
				queryClient: appQueryClient,
				persister: queryPersistOptions.persister,
			});

			const saved = await AsyncStorage.getItem(PERSISTED_CACHE_KEY);
			const savedKeys = JSON.parse(saved ?? "{}").clientState.queries.map(
				(query: { queryKey: unknown }) => JSON.stringify(query.queryKey),
			);
			expect(savedKeys).toEqual(
				expect.arrayContaining([
					JSON.stringify(queryKeys.wellbeingCategories),
					JSON.stringify(queryKeys.wellbeingModulesList(null)),
					JSON.stringify(queryKeys.wellbeingModule(SLEEP_WELL.id)),
				]),
			);
			await lists.unmount();
		});
	});
});
