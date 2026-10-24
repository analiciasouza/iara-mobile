import {
	type InfiniteData,
	notifyManager,
	QueryClient,
	QueryClientProvider,
} from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { ApiError } from "@/api/client";
import type {
	LessonPlan,
	LessonPlanPage,
	LessonPlanStatus,
} from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import { POLLING_INTERVAL_MS } from "@/hooks/use-lesson-plan-polling";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	lessonPlansPage,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import {
	type LessonPlanAnswers,
	mockedClassOptions,
	mockedFileCount,
	mockedFilterLessonPlans,
	mockedLessonPlanBackend,
	mockedLessonPlanContent,
	mockedProgressPercent,
	mockedSubjectFilters,
	SIMULATED_COMPLETED_AFTER_MS,
	SIMULATED_PROCESSING_AFTER_MS,
	SIMULATED_RESPONSE_DELAY_MS,
	useCreateLessonPlan,
	useLessonPlan,
	useRetryLessonPlan,
} from "./lesson-plans";

const ANSWERS: LessonPlanAnswers = {
	subject: "Biologia",
	grade: "1º ano Ensino Médio",
	title: "A Célula Viva e suas Organelas",
	topic: "Organelas celulares",
};
const ONE_MILLISECOND = 1;
const START = new Date("2026-10-11T12:00:00.000Z");
const UNKNOWN_ID = "dd000000-0000-4000-8000-00000000ffff";
const fetchSpy = jest.fn();

// O relógio é falso: a resposta simulada e a linha do tempo da geração só andam com o teste.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

// Cada chamada ao backend de mentira leva o tempo de uma resposta simulada.
async function answered<Value>(request: Promise<Value>): Promise<Value> {
	await jest.advanceTimersByTimeAsync(SIMULATED_RESPONSE_DELAY_MS);
	return request;
}

function createPlan() {
	return answered(mockedLessonPlanBackend.create(ANSWERS));
}

function retrieve(id: string, listedPlan?: LessonPlan) {
	return answered(mockedLessonPlanBackend.retrieve(id, listedPlan));
}

describe("lesson plans (mock)", () => {
	// O TanStack Query entrega cada resultado em um temporizador de espera zero, e o relógio falso
	// adia em 1 ms o que é agendado durante um avanço. Com a entrega em microtarefa, o resultado
	// chega ao hook no mesmo avanço que trouxe a resposta.
	beforeAll(() => {
		notifyManager.setScheduler(queueMicrotask);
	});

	afterAll(() => {
		notifyManager.setScheduler((notify) => setTimeout(notify, 0));
	});

	beforeEach(() => {
		jest.useFakeTimers({ now: START });
		fetchSpy.mockReset();
		globalThis.fetch = fetchSpy;
	});

	afterEach(async () => {
		await cleanup();
		jest.useRealTimers();
		// Nada neste módulo pode falar com a rede.
		expect(fetchSpy).not.toHaveBeenCalled();
	});

	describe("backend: create", () => {
		it("answers only after the simulated response time", async () => {
			const onAnswer = jest.fn();
			mockedLessonPlanBackend.create(ANSWERS).then(onAnswer);

			await jest.advanceTimersByTimeAsync(
				SIMULATED_RESPONSE_DELAY_MS - ONE_MILLISECOND,
			);
			expect(onAnswer).not.toHaveBeenCalled();

			await jest.advanceTimersByTimeAsync(ONE_MILLISECOND);
			expect(onAnswer).toHaveBeenCalledTimes(1);
		});

		it("accepts the answers and returns the plan as PENDING, in the shape of the schema", async () => {
			const plan = await createPlan();

			expect(plan).toMatchObject({
				...ANSWERS,
				status: "PENDING",
				content: null,
				error_message: "",
				generated_at: null,
			});
			expect(plan.created_at).toBe(plan.updated_at);
			expect(new Date(plan.created_at).toISOString()).toBe(plan.created_at);
		});

		it("fills the two fields the design does not ask with the defaults of the schema", async () => {
			const plan = await createPlan();

			expect(plan.duration_minutes).toBe(50);
			expect(plan.notes).toBe("");
		});

		it("gives every created plan an id of its own", async () => {
			const first = await createPlan();
			const second = await createPlan();

			expect(first.id).not.toBe(second.id);
		});
	});

	describe("backend: retrieve", () => {
		it("keeps a created plan PENDING until the processing time", async () => {
			const { id } = await createPlan();
			// A geração começou quando a resposta do envio chegou, e a consulta abaixo leva o
			// mesmo tempo para responder: ela é atendida 1 ms antes do prazo.
			jest.setSystemTime(
				START.getTime() + SIMULATED_PROCESSING_AFTER_MS - ONE_MILLISECOND,
			);

			const plan = await retrieve(id);

			expect(plan.status).toBe("PENDING");
		});

		it("moves a created plan to PROCESSING and then to COMPLETED, with the example content", async () => {
			const { id } = await createPlan();

			await jest.advanceTimersByTimeAsync(SIMULATED_PROCESSING_AFTER_MS);
			const processing = await retrieve(id);
			await jest.advanceTimersByTimeAsync(SIMULATED_COMPLETED_AFTER_MS);
			const completed = await retrieve(id);

			expect(processing).toMatchObject({ status: "PROCESSING", content: null });
			expect(completed.status).toBe("COMPLETED");
			expect(completed.content).toEqual({
				objectives: [],
				steps: [],
				resources: [],
				assessment: "",
			});
			expect(completed.generated_at).toBe(completed.updated_at);
			expect(completed).toMatchObject(ANSWERS);
		});

		it("returns a plan of the real list exactly as the list delivered it", async () => {
			await expect(retrieve(ETHICS.id, ETHICS)).resolves.toBe(ETHICS);
		});

		it("does not move a plan of the real list along the simulated timeline", async () => {
			await retrieve(BRAZIL_EMPIRE.id, BRAZIL_EMPIRE);
			await jest.advanceTimersByTimeAsync(2 * SIMULATED_COMPLETED_AFTER_MS);

			const plan = await retrieve(BRAZIL_EMPIRE.id, BRAZIL_EMPIRE);

			expect(plan.status).toBe("PENDING");
		});

		it("answers like a 404 for an id nobody knows", async () => {
			const failure = await answered(
				mockedLessonPlanBackend
					.retrieve(UNKNOWN_ID)
					.catch((error: unknown) => error),
			);

			expect(failure).toBeInstanceOf(ApiError);
			expect(failure).toMatchObject({ code: "NOT_FOUND", status: 404 });
		});
	});

	describe("backend: retry", () => {
		it("restarts a failed plan of the list as PENDING, without the error message", async () => {
			const failed = { ...VARGAS_ERA, id: "retry-of-a-listed-plan" };

			const retried = await answered(
				mockedLessonPlanBackend.retry(failed.id, failed),
			);

			expect(retried).toMatchObject({
				id: failed.id,
				title: failed.title,
				status: "PENDING",
				error_message: "",
				content: null,
			});
		});

		it("puts the retried plan on the simulated timeline, even with the list still saying FAILED", async () => {
			const failed = { ...VARGAS_ERA, id: "retry-then-follow" };
			await answered(mockedLessonPlanBackend.retry(failed.id, failed));

			await jest.advanceTimersByTimeAsync(SIMULATED_COMPLETED_AFTER_MS);
			const plan = await retrieve(failed.id, failed);

			expect(plan.status).toBe("COMPLETED");
		});

		it("restarts a plan created here without being told which plan is shown", async () => {
			const { id } = await createPlan();
			await jest.advanceTimersByTimeAsync(SIMULATED_COMPLETED_AFTER_MS);

			const retried = await answered(mockedLessonPlanBackend.retry(id));

			expect(retried).toMatchObject({ ...ANSWERS, id, status: "PENDING" });
		});

		it("answers like a 404 for an id nobody knows", async () => {
			const failure = await answered(
				mockedLessonPlanBackend
					.retry(UNKNOWN_ID)
					.catch((error: unknown) => error),
			);

			expect(failure).toMatchObject({ code: "NOT_FOUND", status: 404 });
		});
	});

	describe("hooks", () => {
		let queryClient: QueryClient;

		function wrapper({ children }: { children: ReactNode }) {
			return (
				<QueryClientProvider client={queryClient}>
					{children}
				</QueryClientProvider>
			);
		}

		function cachedPlan(id: string) {
			return queryClient.getQueryData<LessonPlan>(queryKeys.lessonPlan(id));
		}

		function cacheList(plans: LessonPlan[]) {
			queryClient.setQueryData<InfiniteData<LessonPlanPage>>(
				queryKeys.lessonPlansList,
				{ pages: [lessonPlansPage(plans)], pageParams: [1] },
			);
		}

		// O detalhe na tela: a primeira resposta leva o tempo de uma resposta simulada.
		async function renderDetail(id: string) {
			const rendered = await renderHook(() => useLessonPlan(id), { wrapper });
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS);
			return rendered;
		}

		beforeEach(() => {
			// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
			queryClient = new QueryClient({
				defaultOptions: {
					queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
					mutations: { gcTime: Number.POSITIVE_INFINITY },
				},
			});
		});

		afterEach(async () => {
			await cleanup();
			queryClient.clear();
		});

		describe("useCreateLessonPlan", () => {
			it("stays pending during the simulated response and then succeeds with the plan", async () => {
				const { result } = await renderHook(() => useCreateLessonPlan(), {
					wrapper,
				});

				await act(async () => result.current.mutate(ANSWERS));
				await advanceTime(SIMULATED_RESPONSE_DELAY_MS - ONE_MILLISECOND);
				expect(result.current.isPending).toBe(true);

				await advanceTime(ONE_MILLISECOND);
				expect(result.current.isSuccess).toBe(true);
				expect(result.current.data).toMatchObject({
					...ANSWERS,
					status: "PENDING",
				});
			});

			it("leaves the created plan in the cache of its detail", async () => {
				const { result } = await renderHook(() => useCreateLessonPlan(), {
					wrapper,
				});

				await act(async () => result.current.mutate(ANSWERS));
				await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

				const created = result.current.data;
				expect(created).toBeDefined();
				expect(cachedPlan(created?.id ?? "")).toEqual(created);
			});
		});

		describe("useLessonPlan", () => {
			it("follows a created plan until it is completed, asking every 3 seconds", async () => {
				const { id } = await createPlan();
				const retrieveSpy = jest.spyOn(mockedLessonPlanBackend, "retrieve");
				const { result } = await renderDetail(id);
				expect(result.current.data?.status).toBe("PENDING");

				await advanceTime(POLLING_INTERVAL_MS + SIMULATED_RESPONSE_DELAY_MS);
				expect(result.current.data?.status).toBe("PROCESSING");

				await advanceTime(SIMULATED_COMPLETED_AFTER_MS);
				expect(result.current.data?.status).toBe("COMPLETED");
				const callsWhenCompleted = retrieveSpy.mock.calls.length;

				await advanceTime(10 * POLLING_INTERVAL_MS);
				expect(retrieveSpy).toHaveBeenCalledTimes(callsWhenCompleted);
				retrieveSpy.mockRestore();
			});

			it("opens a plan of the real list from the cached list", async () => {
				cacheList([COLD_WAR, VARGAS_ERA]);

				const { result } = await renderDetail(VARGAS_ERA.id);

				expect(result.current.data).toEqual(VARGAS_ERA);
			});

			it("fails like a 404 for a plan that is neither created here nor in the list", async () => {
				cacheList([COLD_WAR]);

				const { result } = await renderDetail(UNKNOWN_ID);

				expect(result.current.data).toBeUndefined();
				expect(result.current.error).toMatchObject({ code: "NOT_FOUND" });
			});
		});

		describe("useRetryLessonPlan", () => {
			it("puts the failed plan on screen back to PENDING and follows it to the end", async () => {
				const failed = { ...VARGAS_ERA, id: "retry-from-the-screen" };
				cacheList([failed]);
				const { result } = await renderHook(
					() => ({
						detail: useLessonPlan(failed.id),
						retry: useRetryLessonPlan(),
					}),
					{ wrapper },
				);
				await advanceTime(SIMULATED_RESPONSE_DELAY_MS);
				expect(result.current.detail.data?.status).toBe("FAILED");

				await act(async () => result.current.retry.mutate(failed.id));
				expect(result.current.retry.isPending).toBe(true);
				await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

				expect(result.current.retry.isSuccess).toBe(true);
				expect(result.current.detail.data).toMatchObject({
					status: "PENDING",
					error_message: "",
				});

				await advanceTime(SIMULATED_COMPLETED_AFTER_MS + POLLING_INTERVAL_MS);
				expect(result.current.detail.data?.status).toBe("COMPLETED");
			});

			it("fails like a 404 when there is no plan to retry", async () => {
				const { result } = await renderHook(() => useRetryLessonPlan(), {
					wrapper,
				});

				await act(async () => result.current.mutate(UNKNOWN_ID));
				await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

				expect(result.current.error).toMatchObject({ code: "NOT_FOUND" });
			});
		});
	});

	describe("example data", () => {
		it("has the same markdown content for every plan", () => {
			const content = mockedLessonPlanContent(COLD_WAR);

			expect(content).toBe(mockedLessonPlanContent(ETHICS));
			expect(content).toContain("## Objetivos de aprendizagem");
		});

		it("offers example classes for Selecione a turma", () => {
			expect(mockedClassOptions()).toEqual([
				"1º ano Ensino Médio",
				"2º ano Ensino Médio",
				"3º ano Ensino Médio",
			]);
		});

		it("says every plan has the 3 files of the design", () => {
			expect(mockedFileCount(COLD_WAR)).toBe(3);
			expect(mockedFileCount(VARGAS_ERA)).toBe(3);
		});

		it.each<[LessonPlanStatus, number | null]>([
			["COMPLETED", 100],
			["PENDING", 40],
			["PROCESSING", 40],
			["FAILED", null],
		])("gives %s the progress percent %s of the design", (status, percent) => {
			expect(mockedProgressPercent(status)).toBe(percent);
		});
	});

	describe("subject filters", () => {
		it("counts the loaded plans of each subject, in order of appearance", () => {
			expect(
				mockedSubjectFilters([COLD_WAR, VARGAS_ERA, ETHICS, BRAZIL_EMPIRE]),
			).toEqual([
				{ subject: "Sociologia", planCount: 1 },
				{ subject: "História", planCount: 2 },
				{ subject: "Filosofia", planCount: 1 },
			]);
		});

		it("has no subject when there is no plan", () => {
			expect(mockedSubjectFilters([])).toEqual([]);
		});
	});

	describe("filter and search", () => {
		const PLANS = [COLD_WAR, ETHICS, VARGAS_ERA, BRAZIL_EMPIRE];

		function titlesOf(plans: LessonPlan[]) {
			return plans.map(({ title }) => title);
		}

		it("keeps every plan without subject and without search", () => {
			expect(
				mockedFilterLessonPlans(PLANS, { subject: null, searchText: "" }),
			).toEqual(PLANS);
		});

		it("keeps only the plans of the selected subject", () => {
			const plans = mockedFilterLessonPlans(PLANS, {
				subject: "História",
				searchText: "",
			});

			expect(titlesOf(plans)).toEqual([VARGAS_ERA.title, BRAZIL_EMPIRE.title]);
		});

		it("searches the title ignoring case, accents and spaces around", () => {
			const plans = mockedFilterLessonPlans(PLANS, {
				subject: null,
				searchText: "  GEOPOLITICA ",
			});

			expect(titlesOf(plans)).toEqual([COLD_WAR.title]);
		});

		it("combines the subject with the search", () => {
			const plans = mockedFilterLessonPlans(PLANS, {
				subject: "História",
				searchText: "reinado",
			});

			expect(titlesOf(plans)).toEqual([BRAZIL_EMPIRE.title]);
		});

		it("finds nothing when no title matches", () => {
			expect(
				mockedFilterLessonPlans(PLANS, {
					subject: null,
					searchText: "química",
				}),
			).toEqual([]);
		});
	});
});
