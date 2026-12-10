import {
	focusManager,
	notifyManager,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { ApiError } from "@/api/client";
import type { LessonPlan, LessonPlanStatus } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import {
	isGenerationInProgress,
	POLLING_GIVE_UP_AFTER_MS,
	POLLING_INTERVAL_MS,
	useLessonPlanPolling,
} from "./use-lesson-plan-polling";

const PLAN_ID = BRAZIL_EMPIRE.id;
const PENDING_PLAN = BRAZIL_EMPIRE;
const PROCESSING_PLAN: LessonPlan = { ...BRAZIL_EMPIRE, status: "PROCESSING" };
const COMPLETED_PLAN: LessonPlan = { ...COLD_WAR, id: PLAN_ID };
const FAILED_PLAN: LessonPlan = { ...VARGAS_ERA, id: PLAN_ID };
const ONE_MILLISECOND = 1;
const LONG_AFTER_THE_LAST_POLL = 10 * POLLING_INTERVAL_MS;

type FetchLessonPlan = jest.Mock<Promise<LessonPlan>, [id: string]>;

// O relógio é falso: o intervalo e o prazo de desistência só andam quando o teste avança o tempo.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

function fetchAnswering(...plans: LessonPlan[]): FetchLessonPlan {
	const fetchLessonPlan: FetchLessonPlan = jest.fn();
	const [lastPlan] = plans.slice(-1);
	for (const plan of plans.slice(0, -1)) {
		fetchLessonPlan.mockResolvedValueOnce(plan);
	}
	return fetchLessonPlan.mockResolvedValue(lastPlan);
}

describe("isGenerationInProgress", () => {
	it.each<[LessonPlanStatus | undefined, boolean]>([
		["PENDING", true],
		["PROCESSING", true],
		["COMPLETED", false],
		["FAILED", false],
		[undefined, false],
	])(
		"says for %s that the generation in progress is %s",
		(status, expected) => {
			expect(isGenerationInProgress(status)).toBe(expected);
		},
	);
});

describe("useLessonPlanPolling", () => {
	let queryClient: QueryClient;

	// O TanStack Query entrega cada resultado em um temporizador de espera zero, e o relógio falso
	// adia em 1 ms o que é agendado durante um avanço: o resultado só chegaria ao hook no avanço
	// seguinte. Com a entrega em microtarefa, ele chega no mesmo avanço que trouxe a resposta.
	beforeAll(() => {
		notifyManager.setScheduler(queueMicrotask);
	});

	afterAll(() => {
		notifyManager.setScheduler((notify) => setTimeout(notify, 0));
	});

	async function renderPolling(fetchLessonPlan: FetchLessonPlan) {
		const wrapper = ({ children }: { children: ReactNode }) => (
			<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
		);
		const rendered = await renderHook(
			() => useLessonPlanPolling(PLAN_ID, fetchLessonPlan),
			{ wrapper },
		);
		// A primeira resposta chega sem esperar intervalo nenhum.
		await advanceTime(0);
		return rendered;
	}

	beforeEach(() => {
		jest.useFakeTimers();
		// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
		queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					gcTime: Number.POSITIVE_INFINITY,
					// Dado sempre no prazo: a volta do foco não busca por conta própria, e o que os
					// testes contam é só o intervalo.
					staleTime: Number.POSITIVE_INFINITY,
				},
			},
		});
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		focusManager.setFocused(undefined);
		jest.useRealTimers();
	});

	describe("detail", () => {
		it("fetches the plan by its id and caches it under the detail key", async () => {
			const fetchLessonPlan = fetchAnswering(COMPLETED_PLAN);

			const { result } = await renderPolling(fetchLessonPlan);

			expect(fetchLessonPlan).toHaveBeenCalledWith(PLAN_ID);
			expect(result.current.data).toEqual(COMPLETED_PLAN);
			expect(queryClient.getQueryData(queryKeys.lessonPlan(PLAN_ID))).toEqual(
				COMPLETED_PLAN,
			);
		});

		it("exposes the error of a plan that could not be fetched", async () => {
			const notFound = new ApiError({
				code: "NOT_FOUND",
				request: "GET /lesson-plans/{id}/",
			});
			const fetchLessonPlan: FetchLessonPlan = jest
				.fn()
				.mockRejectedValue(notFound);

			const { result } = await renderPolling(fetchLessonPlan);

			expect(result.current.error).toBe(notFound);
			expect(result.current.isTakingTooLong).toBe(false);
		});
	});

	describe("interval", () => {
		it.each([
			["PENDING", PENDING_PLAN],
			["PROCESSING", PROCESSING_PLAN],
		])(
			"asks again every 3 seconds while the plan is %s",
			async (_status, plan) => {
				const fetchLessonPlan = fetchAnswering(plan);
				await renderPolling(fetchLessonPlan);
				expect(fetchLessonPlan).toHaveBeenCalledTimes(1);

				await advanceTime(POLLING_INTERVAL_MS - ONE_MILLISECOND);
				expect(fetchLessonPlan).toHaveBeenCalledTimes(1);

				await advanceTime(ONE_MILLISECOND);
				expect(fetchLessonPlan).toHaveBeenCalledTimes(2);

				await advanceTime(POLLING_INTERVAL_MS);
				expect(fetchLessonPlan).toHaveBeenCalledTimes(3);
			},
		);

		it.each([
			["COMPLETED", COMPLETED_PLAN],
			["FAILED", FAILED_PLAN],
		])("never asks again for a plan that is %s", async (_status, plan) => {
			const fetchLessonPlan = fetchAnswering(plan);
			await renderPolling(fetchLessonPlan);

			await advanceTime(LONG_AFTER_THE_LAST_POLL);

			expect(fetchLessonPlan).toHaveBeenCalledTimes(1);
		});

		it("follows the plan until it is completed and then stops", async () => {
			const fetchLessonPlan = fetchAnswering(
				PENDING_PLAN,
				PROCESSING_PLAN,
				COMPLETED_PLAN,
			);
			const { result } = await renderPolling(fetchLessonPlan);
			expect(result.current.data?.status).toBe("PENDING");

			await advanceTime(POLLING_INTERVAL_MS);
			expect(result.current.data?.status).toBe("PROCESSING");

			await advanceTime(POLLING_INTERVAL_MS);
			expect(result.current.data).toEqual(COMPLETED_PLAN);

			await advanceTime(LONG_AFTER_THE_LAST_POLL);
			expect(fetchLessonPlan).toHaveBeenCalledTimes(3);
		});

		it("stops when the generation fails, keeping the error message of the plan", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN, FAILED_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);

			await advanceTime(POLLING_INTERVAL_MS);
			await advanceTime(LONG_AFTER_THE_LAST_POLL);

			expect(result.current.data?.error_message).toBe(
				FAILED_PLAN.error_message,
			);
			expect(fetchLessonPlan).toHaveBeenCalledTimes(2);
		});

		it("stops when the screen is closed", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN);
			const { unmount } = await renderPolling(fetchLessonPlan);

			await unmount();
			await advanceTime(LONG_AFTER_THE_LAST_POLL);

			expect(fetchLessonPlan).toHaveBeenCalledTimes(1);
		});
	});

	describe("background", () => {
		it("is suspended while the app is not focused and resumes when it is back", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN);
			await renderPolling(fetchLessonPlan);

			await act(async () => focusManager.setFocused(false));
			await advanceTime(LONG_AFTER_THE_LAST_POLL);
			expect(fetchLessonPlan).toHaveBeenCalledTimes(1);

			await act(async () => focusManager.setFocused(true));
			await advanceTime(POLLING_INTERVAL_MS);
			expect(fetchLessonPlan).toHaveBeenCalledTimes(2);
		});
	});

	describe("giving up", () => {
		it("is not taking too long just before the limit of about 3 minutes", async () => {
			const { result } = await renderPolling(fetchAnswering(PENDING_PLAN));

			await advanceTime(POLLING_GIVE_UP_AFTER_MS - ONE_MILLISECOND);

			expect(result.current.isTakingTooLong).toBe(false);
		});

		it("says it is taking too long at the limit and stops asking", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);

			await advanceTime(POLLING_GIVE_UP_AFTER_MS);
			const callsAtTheLimit = fetchLessonPlan.mock.calls.length;
			await advanceTime(LONG_AFTER_THE_LAST_POLL);

			expect(result.current.isTakingTooLong).toBe(true);
			expect(result.current.data?.status).toBe("PENDING");
			expect(fetchLessonPlan).toHaveBeenCalledTimes(callsAtTheLimit);
		});

		it("does not restart the limit when the plan goes from PENDING to PROCESSING", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN, PROCESSING_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);

			await advanceTime(POLLING_GIVE_UP_AFTER_MS);

			expect(result.current.data?.status).toBe("PROCESSING");
			expect(result.current.isTakingTooLong).toBe(true);
		});

		it("shows the plan when a manual reload finds it completed", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);
			await advanceTime(POLLING_GIVE_UP_AFTER_MS);
			fetchLessonPlan.mockResolvedValue(COMPLETED_PLAN);

			await act(async () => {
				await result.current.refetch();
			});
			await advanceTime(0);

			expect(result.current.data).toEqual(COMPLETED_PLAN);
			expect(result.current.isTakingTooLong).toBe(false);
		});

		it("keeps waiting for a manual reload when the plan is still not ready", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);
			await advanceTime(POLLING_GIVE_UP_AFTER_MS);
			const callsAtTheLimit = fetchLessonPlan.mock.calls.length;

			await act(async () => {
				await result.current.refetch();
			});
			await advanceTime(LONG_AFTER_THE_LAST_POLL);

			expect(result.current.isTakingTooLong).toBe(true);
			expect(fetchLessonPlan).toHaveBeenCalledTimes(callsAtTheLimit + 1);
		});
	});

	describe("retry", () => {
		// É o que a nova tentativa faz: grava no cache o plano de volta a `PENDING`.
		async function retryGeneration() {
			await act(async () => {
				queryClient.setQueryData(queryKeys.lessonPlan(PLAN_ID), PENDING_PLAN);
			});
		}

		it("asks again every 3 seconds after a failed plan goes back to PENDING", async () => {
			const fetchLessonPlan = fetchAnswering(FAILED_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);
			fetchLessonPlan.mockResolvedValue(ETHICS);

			await retryGeneration();
			expect(result.current.data?.status).toBe("PENDING");
			await advanceTime(POLLING_INTERVAL_MS);

			expect(fetchLessonPlan).toHaveBeenCalledTimes(2);
			expect(result.current.data?.status).toBe("PROCESSING");
		});

		it("gives the new attempt a limit of its own", async () => {
			const fetchLessonPlan = fetchAnswering(PENDING_PLAN, FAILED_PLAN);
			const { result } = await renderPolling(fetchLessonPlan);
			await advanceTime(POLLING_INTERVAL_MS);
			expect(result.current.data?.status).toBe("FAILED");
			fetchLessonPlan.mockResolvedValue(PENDING_PLAN);

			await retryGeneration();
			await advanceTime(POLLING_GIVE_UP_AFTER_MS - ONE_MILLISECOND);
			expect(result.current.isTakingTooLong).toBe(false);

			await advanceTime(ONE_MILLISECOND);
			expect(result.current.isTakingTooLong).toBe(true);
		});
	});
});
