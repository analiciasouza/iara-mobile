import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import {
	errorResponse,
	type FakeApi,
	installFakeApi,
	queryParamsOf,
} from "@/test-support/fake-api";

import { queryKeys } from "./query-keys";
import { fetchDailySummary, useDailySummary } from "./reports";

const TODAY = {
	startsAfter: "2026-10-24T03:00:00.000Z",
	startsBefore: "2026-10-25T02:59:59.999Z",
};
const SUMMARY = { lesson_plans: 1, lessons: 2, activities: 3 };
const SUMMARY_PATH = "/reports/daily-summary/";

describe("reports api", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
	});

	describe("fetchDailySummary", () => {
		it("asks for the summary of the window and returns the three numbers", async () => {
			api.onAnyQuery("GET", SUMMARY_PATH, () => ({
				status: 200,
				body: SUMMARY,
			}));

			const summary = await fetchDailySummary(TODAY);

			const [request] = api.requestsToAnyQuery("GET", SUMMARY_PATH);
			expect(summary).toEqual(SUMMARY);
			expect(queryParamsOf(request)).toEqual({
				starts_after: TODAY.startsAfter,
				starts_before: TODAY.startsBefore,
			});
		});

		it("rejects with the error of the backend", async () => {
			api.onAnyQuery("GET", SUMMARY_PATH, () =>
				errorResponse(400, "VALIDATION", "Janela inválida."),
			);

			await expect(fetchDailySummary(TODAY)).rejects.toMatchObject({
				code: "VALIDATION",
			});
		});
	});

	describe("useDailySummary", () => {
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

		it("caches the summary under the key of the window", async () => {
			api.onAnyQuery("GET", SUMMARY_PATH, () => ({
				status: 200,
				body: SUMMARY,
			}));

			const { result } = await renderHook(() => useDailySummary(TODAY), {
				wrapper,
			});

			await waitFor(() => expect(result.current.data).toEqual(SUMMARY));
			expect(queryClient.getQueryData(queryKeys.dailySummary(TODAY))).toEqual(
				SUMMARY,
			);
		});
	});
});
