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
	COLD_WAR_REFINED,
	lessonPlanFeedbackPath,
	lessonPlanPath,
	lessonPlanRefinePath,
	lessonPlansPage,
	lessonPlansPagePath,
	ORPHAN_REFINEMENT,
	POSITIVE_FEEDBACK,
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
const SAVE_FEEDBACK_LABEL = "Salvar avaliação";
const REFINE_LABEL = "Pedir refinamento";
const INSTRUCTIONS_LABEL = "O que você quer mudar?, obrigatório";
const INSTRUCTIONS = "Inclua uma atividade em grupo.";
const STATUS_REFUSED_MESSAGE = "O plano precisa estar concluído.";
const DAILY_LIMIT_MESSAGE = "Você atingiu o limite de gerações de hoje.";
const PENDING_REFINEMENT: LessonPlan = {
	...COLD_WAR_REFINED,
	status: "PENDING",
	content: null,
	generated_at: null,
};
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

async function openLoadedPlan(plan: LessonPlan) {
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

describe("lesson plan detail screen", () => {
	let api: FakeApi;

	function servePlan(plan: LessonPlan) {
		api.on("GET", lessonPlanPath(plan.id), () => ({ status: 200, body: plan }));
	}

	function detailRequests(plan: LessonPlan) {
		return api.requestsTo("GET", lessonPlanPath(plan.id));
	}

	function retryRequests(plan: LessonPlan) {
		return api.requestsTo("POST", retryPath(plan.id));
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

	describe("rating of a completed plan", () => {
		function serveFeedback(feedback = POSITIVE_FEEDBACK) {
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () => ({
				status: 200,
				body: feedback,
			}));
		}

		function feedbackRequests() {
			return api.requestsTo("PUT", lessonPlanFeedbackPath(COLD_WAR.id));
		}

		async function press(name: string) {
			await fireEvent.press(button(name));
			await advanceTime(0);
			await advanceTime(0);
		}

		it("shows the rating and the comment the plan already has", async () => {
			const ratedPlan = { ...COLD_WAR, feedback: POSITIVE_FEEDBACK };
			servePlan(ratedPlan);
			await openLoadedPlan(ratedPlan);

			expect(screen.getByText("Avaliação atual: Bom")).toBeOnTheScreen();
			expect(
				screen.getByRole("radio", { name: "Bom", checked: true }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("Comentário, opcional")).toHaveProp(
				"value",
				POSITIVE_FEEDBACK.comment,
			);
		});

		it("saves the rating and shows it as current, without asking for the plan again", async () => {
			serveFeedback();
			await openLoadedPlan(COLD_WAR);

			await fireEvent.press(screen.getByRole("radio", { name: "Bom" }));
			await press(SAVE_FEEDBACK_LABEL);

			expect(feedbackRequests()[0].body).toEqual({ rating: "POSITIVE" });
			expect(screen.getByText("Avaliação salva.")).toBeOnTheScreen();
			expect(screen.getByText("Avaliação atual: Bom")).toBeOnTheScreen();
			expect(detailRequests(COLD_WAR)).toHaveLength(1);
		});

		it("sends the comment again when only the rating changes", async () => {
			const ratedPlan = { ...COLD_WAR, feedback: POSITIVE_FEEDBACK };
			servePlan(ratedPlan);
			serveFeedback({ ...POSITIVE_FEEDBACK, rating: "NEGATIVE" });
			await openLoadedPlan(ratedPlan);

			await fireEvent.press(screen.getByRole("radio", { name: "Ruim" }));
			await press(SAVE_FEEDBACK_LABEL);

			expect(feedbackRequests()[0].body).toEqual({
				rating: "NEGATIVE",
				comment: POSITIVE_FEEDBACK.comment,
			});
			expect(screen.getByText("Avaliação atual: Ruim")).toBeOnTheScreen();
		});

		it("explains in the form when the plan is no longer completed, and reloads it", async () => {
			api.on("PUT", lessonPlanFeedbackPath(COLD_WAR.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					status: [STATUS_REFUSED_MESSAGE],
				}),
			);
			await openLoadedPlan(COLD_WAR);

			await fireEvent.press(screen.getByRole("radio", { name: "Bom" }));
			await press(SAVE_FEEDBACK_LABEL);

			expect(screen.getByRole("alert")).toHaveTextContent(
				STATUS_REFUSED_MESSAGE,
			);
			expect(detailRequests(COLD_WAR)).toHaveLength(2);
		});

		it("disables saving without connection for a cached plan", async () => {
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(button(SAVE_FEEDBACK_LABEL)).toBeDisabled();
			expect(button(REFINE_LABEL)).toBeDisabled();
		});

		it("does not break on a plan from an old cache, without the new fields", async () => {
			const {
				feedback: _feedback,
				refined_from: _refinedFrom,
				refinement_instructions: _instructions,
				...oldPlan
			} = COLD_WAR;
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), oldPlan);
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(
				screen.getByRole("radio", { name: "Bom", checked: false }),
			).toBeOnTheScreen();
			expect(screen.queryByText("Versão refinada")).toBeNull();
		});

		it.each([
			["in generation", BRAZIL_EMPIRE],
			["failed", VARGAS_ERA],
		])("is not offered for a plan %s", async (_status, plan) => {
			await openLoadedPlan(plan);

			expect(screen.queryByRole("radio")).toBeNull();
			expect(
				screen.queryByRole("button", { name: SAVE_FEEDBACK_LABEL }),
			).toBeNull();
			expect(screen.queryByRole("button", { name: REFINE_LABEL })).toBeNull();
		});

		it("is not offered for a completed plan without content", async () => {
			const withoutContent = { ...COLD_WAR, content: null };
			servePlan(withoutContent);
			await openLoadedPlan(withoutContent);

			expect(screen.queryByRole("radio")).toBeNull();
			expect(screen.queryByRole("button", { name: REFINE_LABEL })).toBeNull();
		});
	});

	describe("refinement", () => {
		function refineRequests() {
			return api.requestsTo("POST", lessonPlanRefinePath(COLD_WAR.id));
		}

		async function requestRefinement() {
			await fireEvent.changeText(
				screen.getByLabelText(INSTRUCTIONS_LABEL),
				INSTRUCTIONS,
			);
			await fireEvent.press(button(REFINE_LABEL));
			await advanceTime(0);
			await advanceTime(0);
		}

		function serveRefinement() {
			servePlan(PENDING_REFINEMENT);
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () => ({
				status: 202,
				body: PENDING_REFINEMENT,
			}));
		}

		it("opens the new plan, follows it to the content, and shows the request", async () => {
			serveRefinement();
			const { router } = await openLoadedPlan(COLD_WAR);

			await requestRefinement();

			expect(refineRequests()[0].body).toEqual({ instructions: INSTRUCTIONS });
			expect(router.getPathname()).toBe(
				`/lesson-plans/${PENDING_REFINEMENT.id}`,
			);
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(INSTRUCTIONS)).toBeOnTheScreen();
			expect(screen.getByText("Versão refinada")).toBeOnTheScreen();

			servePlan(COLD_WAR_REFINED);
			await advanceTime(POLLING_INTERVAL_MS);

			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
		});

		it("goes back to the original plan, which stays intact", async () => {
			serveRefinement();
			const { router } = await openLoadedPlan(COLD_WAR);
			await requestRefinement();

			await fireEvent.press(button("Voltar"));
			await advanceTime(0);

			expect(router.getPathname()).toBe(`/lesson-plans/${COLD_WAR.id}`);
			expect(
				queryClient.getQueryData(queryKeys.lessonPlan(COLD_WAR.id)),
			).toEqual(COLD_WAR);
			expect(screen.getByLabelText(INSTRUCTIONS_LABEL)).toHaveProp("value", "");
		});

		it("keeps the text and stays on the plan at the daily limit", async () => {
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () =>
				errorResponse(429, "RATE_LIMITED", DAILY_LIMIT_MESSAGE),
			);
			const { router } = await openLoadedPlan(COLD_WAR);

			await requestRefinement();

			expect(screen.getByRole("alert")).toHaveTextContent(DAILY_LIMIT_MESSAGE);
			expect(screen.getByLabelText(INSTRUCTIONS_LABEL)).toHaveProp(
				"value",
				INSTRUCTIONS,
			);
			expect(router.getPathname()).toBe(`/lesson-plans/${COLD_WAR.id}`);
			expect(refineRequests()).toHaveLength(1);
		});

		it("explains in the form when the plan is no longer completed, and reloads it", async () => {
			api.on("POST", lessonPlanRefinePath(COLD_WAR.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					status: [STATUS_REFUSED_MESSAGE],
				}),
			);
			await openLoadedPlan(COLD_WAR);

			await requestRefinement();

			expect(screen.getByRole("alert")).toHaveTextContent(
				STATUS_REFUSED_MESSAGE,
			);
			expect(detailRequests(COLD_WAR)).toHaveLength(2);
		});
	});

	describe("refined version", () => {
		it("shows the request, even when the original no longer exists", async () => {
			const orphan = { ...COLD_WAR_REFINED, refined_from: null };
			servePlan(orphan);
			await openLoadedPlan(orphan);

			expect(screen.getByText("Versão refinada")).toBeOnTheScreen();
			expect(
				screen.getByText(COLD_WAR_REFINED.refinement_instructions),
			).toBeOnTheScreen();
		});

		it("says nothing about versions on an original plan", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(screen.queryByText("Versão refinada")).toBeNull();
		});

		it("offers no new attempt when the original was deleted before the generation", async () => {
			servePlan(ORPHAN_REFINEMENT);
			await openLoadedPlan(ORPHAN_REFINEMENT);

			expect(screen.getByRole("alert")).toHaveTextContent(
				ORPHAN_REFINEMENT.error_message,
			);
			expect(
				screen.queryByRole("button", { name: "Tentar novamente" }),
			).toBeNull();
		});

		it("offers a new attempt on a failed version that still has its original", async () => {
			const failedVersion = { ...ORPHAN_REFINEMENT, refined_from: COLD_WAR.id };
			servePlan(failedVersion);
			await openLoadedPlan(failedVersion);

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
