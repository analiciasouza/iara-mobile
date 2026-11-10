import AsyncStorage from "@react-native-async-storage/async-storage";
import {
	type InfiniteData,
	notifyManager,
	onlineManager,
} from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import type { LessonPlan, LessonPlanPage } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import {
	GENERATING_MESSAGE,
	TAKING_TOO_LONG_MESSAGE,
} from "@/components/lesson-plan-generation-status";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import {
	POLLING_GIVE_UP_AFTER_MS,
	POLLING_INTERVAL_MS,
} from "@/hooks/use-lesson-plan-polling";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import {
	DAILY_LIMIT_MESSAGE,
	PLAN_CHANGED_MESSAGE,
	REGENERATION_LIMIT_MESSAGE,
} from "@/lib/lesson-plan-feedback";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	COLD_WAR_AWAITING_FEEDBACK,
	COLD_WAR_GENERATION,
	lessonPlanPath,
	lessonPlansPage,
	lessonPlansPagePath,
	type ServedLessonPlan,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const NOT_FOUND_MESSAGE =
	"Não encontramos este item. Ele pode ter sido removido.";
const RETRY_FAILED_MESSAGE = "Não foi possível tentar de novo agora.";
const UNKNOWN_ID = "dd000000-0000-4000-8000-00000000ffff";
const LISTED_PLANS = [COLD_WAR, VARGAS_ERA, BRAZIL_EMPIRE];
const SAMPLE_NOTICE = /Conteúdo de exemplo/;
const RETRIED_PLAN: LessonPlan = {
	...VARGAS_ERA,
	status: "PENDING",
	error_message: "",
};
const COMPLETED_AFTER_RETRY: LessonPlan = {
	...VARGAS_ERA,
	status: "COMPLETED",
	error_message: "",
	content: COLD_WAR.content,
};
const FEEDBACK_QUESTION = "Este plano serve?";
const INSTRUCTIONS_LABEL = "O que ajustar?, obrigatório";
const ADJUSTMENT = "Inclua uma atividade em grupo";
const SECOND_GENERATION_ID = "ee000000-0000-4000-8000-000000000002";
// Depois de Não ou Detalhar: o plano volta em `PENDING`, com a versão 2 a caminho.
const REGENERATING_PLAN: ServedLessonPlan = {
	...COLD_WAR_AWAITING_FEEDBACK,
	status: "PENDING",
	content: null,
	generated_at: null,
	current_generation: {
		...COLD_WAR_GENERATION,
		id: SECOND_GENERATION_ID,
		version: 2,
		status: "PENDING",
		feedback: "",
		feedback_at: null,
	},
};
// A versão 2 pronta, esperando a resposta do professor.
const SECOND_VERSION_AWAITING: ServedLessonPlan = {
	...REGENERATING_PLAN,
	status: "COMPLETED",
	content: COLD_WAR.content,
	generated_at: COLD_WAR.generated_at,
	current_generation: {
		...COLD_WAR_GENERATION,
		id: SECOND_GENERATION_ID,
		version: 2,
		feedback: "",
		feedback_at: null,
	},
};

// O relógio é falso: o intervalo de consulta e o prazo de desistência só andam quando o teste
// avança o tempo.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

async function openPlan(planId: string) {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: `/lesson-plans/${planId}`,
	});
	// A sessão é lida do aparelho, e a resposta da API chega, sem o relógio andar.
	await advanceTime(0);
	await advanceTime(0);
	return { router };
}

async function openLoadedPlan(plan: ServedLessonPlan) {
	const opened = await openPlan(plan.id);
	expect(screen.getByRole("header", { name: plan.title })).toBeOnTheScreen();
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function retryPath(planId: string) {
	return `${lessonPlanPath(planId)}retry/`;
}

function feedbackPath(planId: string) {
	return `${lessonPlanPath(planId)}feedback/`;
}

describe("lesson plan detail screen", () => {
	let api: FakeApi;

	function servePlan(plan: ServedLessonPlan) {
		api.on("GET", lessonPlanPath(plan.id), () => ({ status: 200, body: plan }));
	}

	function detailRequests(plan: ServedLessonPlan) {
		return api.requestsTo("GET", lessonPlanPath(plan.id));
	}

	function retryRequests(plan: LessonPlan) {
		return api.requestsTo("POST", retryPath(plan.id));
	}

	function feedbackBodies() {
		return api
			.requestsTo("POST", feedbackPath(COLD_WAR_AWAITING_FEEDBACK.id))
			.map(({ body }) => body);
	}

	function answerFeedbackWith(
		response: () => FakeApiResponse | Promise<FakeApiResponse>,
	) {
		api.on("POST", feedbackPath(COLD_WAR_AWAITING_FEEDBACK.id), response);
	}

	// O que a lista de planos, por baixo do detalhe na pilha, já tem em cache.
	function cacheList(plans: LessonPlan[]) {
		queryClient.setQueryData<InfiniteData<LessonPlanPage>>(
			queryKeys.lessonPlansList,
			{ pages: [lessonPlansPage(plans)], pageParams: [1] },
		);
	}

	// O TanStack Query entrega cada resultado em um temporizador de espera zero, e o relógio falso
	// adia em 1 ms o que é agendado durante um avanço. Com a entrega em microtarefa, o resultado
	// chega à tela no mesmo avanço que trouxe a resposta.
	beforeAll(() => {
		notifyManager.setScheduler(queueMicrotask);
	});

	afterAll(() => {
		notifyManager.setScheduler((notify) => setTimeout(notify, 0));
	});

	beforeEach(async () => {
		api = installFakeApi();
		serveLessonPlans(api, LISTED_PLANS);
		for (const plan of LISTED_PLANS) {
			servePlan(plan);
		}
		api.on("GET", lessonPlanPath(UNKNOWN_ID), () =>
			errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE),
		);
		cacheList(LISTED_PLANS);
		await saveTokenPair(TOKEN_PAIR);
		jest.useFakeTimers();
	});

	afterEach(async () => {
		await cleanup();
		// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
		// temporizador de descarte pendurado e o Jest não termina.
		await queryClient.cancelQueries();
		jest.useRealTimers();
		queryClient.clear();
		onlineManager.setOnline(true);
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	describe("loading", () => {
		it("announces the loading until the plan arrives from the API", async () => {
			const planGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => planGate.promise);
			await openPlan(COLD_WAR.id);

			expect(
				screen.getByRole("progressbar", { name: "Carregando plano de aula" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: COLD_WAR.title })).toBeNull();

			await act(async () => planGate.resolve({ status: 200, body: COLD_WAR }));
			await advanceTime(0);

			expect(
				screen.getByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
			expect(detailRequests(COLD_WAR)).toHaveLength(1);
		});
	});

	describe("completed plan", () => {
		it("shows the data of the plan and the status in text", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(screen.getByText("Sociologia • Ensino Médio")).toBeOnTheScreen();
			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
		});

		it("shows the content of the API in its four sections, without an example notice", async () => {
			await openLoadedPlan(COLD_WAR);

			for (const section of [
				"Objetivos",
				"Desenvolvimento",
				"Recursos",
				"Avaliação",
			]) {
				expect(screen.getByRole("header", { name: section })).toBeOnTheScreen();
			}
			expect(
				screen.getByText("Compreender a bipolaridade do pós-guerra"),
			).toBeOnTheScreen();
			expect(screen.getByText("Abertura")).toBeOnTheScreen();
			expect(screen.getByText("10 min")).toBeOnTheScreen();
			expect(screen.getByText("Mapa-múndi de 1960")).toBeOnTheScreen();
			expect(
				screen.getByText("Debate em grupos sobre a corrida armamentista."),
			).toBeOnTheScreen();
			expect(screen.queryByText(SAMPLE_NOTICE)).toBeNull();
		});

		it("shows only the header of a completed plan that came without content", async () => {
			const withoutContent = { ...COLD_WAR, content: null };
			servePlan(withoutContent);
			await openLoadedPlan(withoutContent);

			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: "Objetivos" })).toBeNull();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
		});

		it("offers no generation action and asks nothing more for a plan that is ready", async () => {
			await openLoadedPlan(COLD_WAR);

			await advanceTime(10 * POLLING_INTERVAL_MS);

			expect(
				screen.queryByRole("button", { name: "Tentar novamente" }),
			).toBeNull();
			expect(screen.queryByRole("button", { name: "Atualizar" })).toBeNull();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
			expect(detailRequests(COLD_WAR)).toHaveLength(1);
		});
	});

	describe("plan in generation", () => {
		it("says that IARA is preparing the plan, without the content", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);

			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: "Objetivos" })).toBeNull();
		});

		it("asks the API for the status again every 3 seconds", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);
			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(1);

			await advanceTime(POLLING_INTERVAL_MS);
			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(2);

			await advanceTime(POLLING_INTERVAL_MS);
			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(3);
		});

		it("shows the content as soon as the API says the plan is completed, and stops asking", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);
			servePlan({
				...BRAZIL_EMPIRE,
				status: "COMPLETED",
				content: COLD_WAR.content,
			});

			await advanceTime(POLLING_INTERVAL_MS);

			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
			const requestsWhenCompleted = detailRequests(BRAZIL_EMPIRE).length;
			await advanceTime(10 * POLLING_INTERVAL_MS);
			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(requestsWhenCompleted);
		});

		it("shows the error of the plan when the generation fails while it is followed", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);
			servePlan({
				...BRAZIL_EMPIRE,
				status: "FAILED",
				error_message: VARGAS_ERA.error_message,
			});

			await advanceTime(POLLING_INTERVAL_MS);

			expect(screen.getByText("Erro ao Processar")).toBeOnTheScreen();
			expect(screen.getByRole("alert")).toHaveTextContent(
				VARGAS_ERA.error_message,
			);
			expect(button("Tentar novamente")).toBeEnabled();
		});

		it("gives up after about 3 minutes, changing the message and offering the reload", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);

			await advanceTime(POLLING_GIVE_UP_AFTER_MS);
			const requestsAtTheLimit = detailRequests(BRAZIL_EMPIRE).length;
			await advanceTime(10 * POLLING_INTERVAL_MS);

			expect(screen.getByText(TAKING_TOO_LONG_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
			expect(button("Atualizar")).toBeEnabled();
			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(requestsAtTheLimit);
		});

		it("asks once more when Atualizar is pressed, showing progress meanwhile", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);
			await advanceTime(POLLING_GIVE_UP_AFTER_MS + POLLING_INTERVAL_MS);
			const requestsAtTheLimit = detailRequests(BRAZIL_EMPIRE).length;
			const reloadGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlanPath(BRAZIL_EMPIRE.id), () => reloadGate.promise);

			await fireEvent.press(button("Atualizar"));
			expect(button("Atualizar")).toBeDisabled();
			await act(async () =>
				reloadGate.resolve({ status: 200, body: BRAZIL_EMPIRE }),
			);
			await advanceTime(0);

			expect(detailRequests(BRAZIL_EMPIRE)).toHaveLength(
				requestsAtTheLimit + 1,
			);
			expect(button("Atualizar")).toBeEnabled();
			expect(screen.getByText(TAKING_TOO_LONG_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("plan awaiting feedback", () => {
		beforeEach(() => {
			servePlan(COLD_WAR_AWAITING_FEEDBACK);
		});

		it("asks whether the plan serves, below the content, with Não, Sim and Detalhar", async () => {
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeOnTheScreen();
			for (const name of ["Não", "Sim", "Detalhar"]) {
				expect(button(name)).toBeEnabled();
			}
			expect(feedbackBodies()).toHaveLength(0);
		});

		it("does not ask about an approved plan", async () => {
			servePlan(COLD_WAR);
			await openLoadedPlan(COLD_WAR);

			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
			expect(
				screen.queryByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeNull();
			expect(screen.queryByRole("button", { name: "Sim" })).toBeNull();
		});

		it("approves the version on the screen with Sim and keeps the plan without the question", async () => {
			answerFeedbackWith(() => ({ status: 200, body: COLD_WAR }));
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);
			const listRequestsBefore = api.requestsTo(
				"GET",
				lessonPlansPagePath(),
			).length;

			await fireEvent.press(button("Sim"));
			await advanceTime(0);
			await advanceTime(0);

			expect(feedbackBodies()).toEqual([
				{ action: "APPROVE", generation: COLD_WAR_GENERATION.id },
			]);
			expect(
				screen.queryByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeNull();
			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(
				listRequestsBefore + 1,
			);
		});

		it("follows the new version after Não, until it is ready to be answered again", async () => {
			answerFeedbackWith(() => ({ status: 202, body: REGENERATING_PLAN }));
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			servePlan(REGENERATING_PLAN);
			await fireEvent.press(button("Não"));
			await advanceTime(0);

			expect(feedbackBodies()).toEqual([
				{ action: "REJECT", generation: COLD_WAR_GENERATION.id },
			]);
			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(
				screen.queryByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeNull();
			const requestsWhilePending = detailRequests(
				COLD_WAR_AWAITING_FEEDBACK,
			).length;

			servePlan(SECOND_VERSION_AWAITING);
			await advanceTime(POLLING_INTERVAL_MS);

			expect(detailRequests(COLD_WAR_AWAITING_FEEDBACK)).toHaveLength(
				requestsWhilePending + 1,
			);
			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeOnTheScreen();

			answerFeedbackWith(() => ({ status: 200, body: COLD_WAR }));
			await fireEvent.press(button("Sim"));
			await advanceTime(0);

			expect(feedbackBodies()[1]).toEqual({
				action: "APPROVE",
				generation: SECOND_GENERATION_ID,
			});
		});

		it("sends the adjustment typed in Detalhar and follows the new version", async () => {
			answerFeedbackWith(() => ({ status: 202, body: REGENERATING_PLAN }));
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Detalhar"));
			await fireEvent.changeText(
				screen.getByLabelText(INSTRUCTIONS_LABEL),
				ADJUSTMENT,
			);
			servePlan(REGENERATING_PLAN);
			await fireEvent.press(button("Enviar ajuste"));
			await advanceTime(0);

			expect(feedbackBodies()).toEqual([
				{
					action: "REFINE",
					instructions: ADJUSTMENT,
					generation: COLD_WAR_GENERATION.id,
				},
			]);
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
		});

		it("does not send an empty adjustment", async () => {
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Detalhar"));
			await fireEvent.press(button("Enviar ajuste"));
			await advanceTime(0);

			expect(
				screen.getByText("Descreva o que ajustar no plano"),
			).toBeOnTheScreen();
			expect(feedbackBodies()).toHaveLength(0);
		});

		it("shows on the field the adjustment the API refused, keeping the text", async () => {
			answerFeedbackWith(() =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					instructions: ["Descreva o que ajustar."],
				}),
			);
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Detalhar"));
			const field = screen.getByLabelText(INSTRUCTIONS_LABEL);
			await fireEvent.changeText(field, ADJUSTMENT);
			await fireEvent.press(button("Enviar ajuste"));
			await advanceTime(0);

			expect(screen.getByText("Descreva o que ajustar.")).toBeOnTheScreen();
			expect(screen.getByLabelText(INSTRUCTIONS_LABEL).props.value).toBe(
				ADJUSTMENT,
			);
			expect(button("Enviar ajuste")).toBeEnabled();
		});

		it("offers approving or creating another plan when the limit of versions is reached", async () => {
			answerFeedbackWith(() =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					action: ["Limite atingido."],
				}),
			);
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Não"));
			await advanceTime(0);

			expect(screen.getByRole("alert")).toHaveTextContent(
				REGENERATION_LIMIT_MESSAGE,
			);
			expect(button("Sim")).toBeEnabled();
			expect(feedbackBodies()).toHaveLength(1);
		});

		it("explains the daily quota and never sends the answer again by itself", async () => {
			answerFeedbackWith(() =>
				errorResponse(
					429,
					"RATE_LIMITED",
					"Muitas requisições. Tente novamente mais tarde.",
				),
			);
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Não"));
			await advanceTime(10 * POLLING_INTERVAL_MS);

			expect(screen.getByRole("alert")).toHaveTextContent(DAILY_LIMIT_MESSAGE);
			expect(feedbackBodies()).toHaveLength(1);
		});

		it("offers reloading when the plan changed, and shows the plan as it is now", async () => {
			answerFeedbackWith(() =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					status: ["Esta versão do plano já recebeu feedback."],
				}),
			);
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Sim"));
			await advanceTime(0);

			expect(screen.getByRole("alert")).toHaveTextContent(PLAN_CHANGED_MESSAGE);
			const requestsBeforeReload = detailRequests(
				COLD_WAR_AWAITING_FEEDBACK,
			).length;
			servePlan(COLD_WAR);
			await fireEvent.press(button("Recarregar"));
			await advanceTime(0);

			expect(detailRequests(COLD_WAR_AWAITING_FEEDBACK)).toHaveLength(
				requestsBeforeReload + 1,
			);
			expect(
				screen.queryByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeNull();
			expect(screen.queryByText(PLAN_CHANGED_MESSAGE)).toBeNull();
		});

		it("sends a single answer when Sim is pressed twice", async () => {
			const answerGate = deferred<FakeApiResponse>();
			answerFeedbackWith(() => answerGate.promise);
			await openLoadedPlan(COLD_WAR_AWAITING_FEEDBACK);

			await fireEvent.press(button("Sim"));
			await fireEvent.press(button("Sim"));

			for (const name of ["Não", "Sim", "Detalhar"]) {
				expect(button(name)).toBeDisabled();
			}
			await act(async () =>
				answerGate.resolve({ status: 200, body: COLD_WAR }),
			);
			await advanceTime(0);

			expect(feedbackBodies()).toHaveLength(1);
			expect(
				screen.queryByRole("header", { name: FEEDBACK_QUESTION }),
			).toBeNull();
		});

		it("keeps the answers disabled without connection, for a cached plan", async () => {
			queryClient.setQueryData(
				queryKeys.lessonPlan(COLD_WAR_AWAITING_FEEDBACK.id),
				COLD_WAR_AWAITING_FEEDBACK,
			);
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR_AWAITING_FEEDBACK.id);

			await fireEvent.press(button("Sim"));

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			for (const name of ["Não", "Sim", "Detalhar"]) {
				expect(button(name)).toBeDisabled();
			}
			expect(feedbackBodies()).toHaveLength(0);
		});
	});

	describe("failed plan", () => {
		it("shows the error message of the plan and the retry button", async () => {
			await openLoadedPlan(VARGAS_ERA);

			expect(screen.getByText("Erro ao Processar")).toBeOnTheScreen();
			expect(screen.getByRole("alert")).toHaveTextContent(
				VARGAS_ERA.error_message,
			);
			expect(button("Tentar novamente")).toBeEnabled();
			expect(retryRequests(VARGAS_ERA)).toHaveLength(0);
		});

		it("restarts the generation from Tentar novamente and follows it to the content", async () => {
			const retryGate = deferred<FakeApiResponse>();
			api.on("POST", retryPath(VARGAS_ERA.id), () => retryGate.promise);
			await openLoadedPlan(VARGAS_ERA);

			await fireEvent.press(button("Tentar novamente"));
			expect(button("Tentar novamente")).toBeDisabled();
			servePlan(RETRIED_PLAN);
			await act(async () =>
				retryGate.resolve({ status: 200, body: RETRIED_PLAN }),
			);
			await advanceTime(0);

			expect(retryRequests(VARGAS_ERA)).toHaveLength(1);
			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByRole("alert")).toBeNull();

			servePlan(COMPLETED_AFTER_RETRY);
			await advanceTime(POLLING_INTERVAL_MS);

			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
		});

		it("updates the list under it with the plan in generation again", async () => {
			api.on("POST", retryPath(VARGAS_ERA.id), () => ({
				status: 200,
				body: RETRIED_PLAN,
			}));
			await openLoadedPlan(VARGAS_ERA);
			const listRequestsBefore = api.requestsTo(
				"GET",
				lessonPlansPagePath(),
			).length;
			serveLessonPlans(api, [COLD_WAR, RETRIED_PLAN, BRAZIL_EMPIRE]);

			await fireEvent.press(button("Tentar novamente"));
			await advanceTime(0);
			await advanceTime(0);

			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(
				listRequestsBefore + 1,
			);
		});

		it("explains when the new attempt fails and keeps the retry button", async () => {
			api.on("POST", retryPath(VARGAS_ERA.id), () =>
				errorResponse(500, "INTERNAL_ERROR", RETRY_FAILED_MESSAGE),
			);
			await openLoadedPlan(VARGAS_ERA);

			await fireEvent.press(button("Tentar novamente"));
			await advanceTime(0);

			expect(screen.getByText(RETRY_FAILED_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(VARGAS_ERA.error_message)).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeEnabled();
			expect(retryRequests(VARGAS_ERA)).toHaveLength(1);
		});

		it("says there is no connection when the new attempt cannot reach the API", async () => {
			api.failNetwork("POST", retryPath(VARGAS_ERA.id));
			await openLoadedPlan(VARGAS_ERA);

			await fireEvent.press(button("Tentar novamente"));
			await advanceTime(0);

			expect(screen.getByText(OFFLINE_MESSAGE)).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeEnabled();
		});
	});

	describe("plan that does not exist", () => {
		it("says that the plan was not found, with a way out", async () => {
			await openPlan(UNKNOWN_ID);

			const alert = screen.getByRole("alert");

			expect(alert).toHaveTextContent(NOT_FOUND_MESSAGE);
			expect(alert).not.toHaveTextContent(/404|NOT_FOUND/);
			expect(button("Tentar novamente")).toBeOnTheScreen();
			expect(button("Voltar")).toBeOnTheScreen();
		});
	});

	describe("offline", () => {
		it("says there is no connection when the plan is not cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(screen.getByRole("alert")).toHaveTextContent(OFFLINE_MESSAGE);
			expect(detailRequests(COLD_WAR)).toHaveLength(0);
		});

		it("opens the cached plan with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(
				screen.getByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Objetivos" }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("retry without connection", () => {
		it("keeps Tentar novamente disabled for a cached failed plan, without retrying", async () => {
			queryClient.setQueryData(queryKeys.lessonPlan(VARGAS_ERA.id), VARGAS_ERA);
			onlineManager.setOnline(false);
			await openPlan(VARGAS_ERA.id);

			await fireEvent.press(button("Tentar novamente"));

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeDisabled();
			expect(retryRequests(VARGAS_ERA)).toHaveLength(0);
		});

		it("enables Tentar novamente again when the connection is back", async () => {
			queryClient.setQueryData(queryKeys.lessonPlan(VARGAS_ERA.id), VARGAS_ERA);
			onlineManager.setOnline(false);
			await openPlan(VARGAS_ERA.id);

			await act(async () => onlineManager.setOnline(true));

			expect(button("Tentar novamente")).toBeEnabled();
		});
	});

	describe("navigation", () => {
		it("goes back to the list of plans, with the Planos de Aula tab selected", async () => {
			const { router } = await openLoadedPlan(COLD_WAR);
			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Planos de Aula"]);

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});

		it("has the list of plans under it in the stack when opened directly by a link", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(
				screen.getByTestId("lesson-plans-list", {
					includeHiddenElements: true,
				}),
			).toBeTruthy();
			expect(screen.queryByTestId("lesson-plans-list")).toBeNull();
		});
	});
});
