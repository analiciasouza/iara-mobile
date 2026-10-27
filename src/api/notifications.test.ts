import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import {
	type FakeApi,
	installFakeApi,
	queryParamsOf,
} from "@/test-support/fake-api";

import {
	type AppNotification,
	fetchNotificationsPage,
	useNotifications,
} from "./notifications";
import { queryKeys } from "./query-keys";

const NOTIFICATIONS_PATH = "/notifications/";

const PLAN_READY: AppNotification = {
	id: "c1000000-0000-4000-8000-000000000001",
	kind: "LESSON_PLAN_COMPLETED",
	title: "Plano de aula pronto",
	message: "O plano Revolução Industrial está pronto.",
	created_at: "2026-10-24T13:00:00Z",
};
const REMINDER: AppNotification = {
	id: "c1000000-0000-4000-8000-000000000002",
	kind: "ACTIVITY_REMINDER",
	title: "Lembrete de atividade",
	message: "Leitura do capítulo 3 começa em breve.",
	created_at: "2026-10-23T11:00:00Z",
};

function page(results: AppNotification[], next: string | null = null) {
	return { status: 200, body: { count: 2, next, previous: null, results } };
}

describe("notifications api", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	it("asks for one page of notifications", async () => {
		api.onAnyQuery("GET", NOTIFICATIONS_PATH, () => page([PLAN_READY]));

		const firstPage = await fetchNotificationsPage(1);

		const [request] = api.requestsToAnyQuery("GET", NOTIFICATIONS_PATH);
		expect(firstPage.results).toEqual([PLAN_READY]);
		expect(queryParamsOf(request)).toEqual({ page: "1" });
	});

	describe("useNotifications", () => {
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
			},
		});

		function wrapper({ children }: { children: ReactNode }) {
			return createElement(
				QueryClientProvider,
				{ client: queryClient },
				children,
			);
		}

		afterEach(async () => {
			await cleanup();
			queryClient.clear();
		});

		it("fetches the first page and the next one only when asked", async () => {
			api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
				page([PLAN_READY], "http://api/notifications/?page=2"),
			);
			api.on("GET", `${NOTIFICATIONS_PATH}?page=2`, () => page([REMINDER]));

			const { result } = await renderHook(() => useNotifications(), {
				wrapper,
			});

			await waitFor(() => expect(result.current.hasNextPage).toBe(true));
			expect(api.requestsToAnyQuery("GET", NOTIFICATIONS_PATH)).toHaveLength(1);

			await act(async () => {
				await result.current.fetchNextPage();
			});

			await waitFor(() =>
				expect(
					result.current.data?.pages.flatMap(({ results }) => results),
				).toEqual([PLAN_READY, REMINDER]),
			);
			expect(result.current.hasNextPage).toBe(false);
			expect(queryClient.getQueryData(queryKeys.notifications)).toBeDefined();
		});

		it("ends the list on an empty page even when the backend points to a next one", async () => {
			api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
				page([], "http://api/notifications/?page=2"),
			);

			const { result } = await renderHook(() => useNotifications(), {
				wrapper,
			});

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(result.current.hasNextPage).toBe(false);
		});

		it("does not ask the API while disabled", async () => {
			const { result } = await renderHook(
				() => useNotifications({ enabled: false }),
				{ wrapper },
			);

			expect(result.current.data).toBeUndefined();
			expect(api.requestsToAnyQuery("GET", NOTIFICATIONS_PATH)).toHaveLength(0);
		});
	});
});
