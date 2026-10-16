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

import { ApiError } from "@/api/client";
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
	mockedLessonPlanBackend,
	SIMULATED_COMPLETED_AFTER_MS,
	SIMULATED_RESPONSE_DELAY_MS,
} from "@/mocks/lesson-plans";
import { type FakeApi, installFakeApi } from "@/test-support/fake-api";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	lessonPlanPath,
	lessonPlansPage,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const SAMPLE_NOTICE =
	"Conteúdo de exemplo: a geração pela IARA ainda não está integrada ao aplicativo.";
const NOT_FOUND_MESSAGE =
	"Não encontramos este item. Ele pode ter sido removido.";
const RETRY_FAILED_MESSAGE = "Não foi possível tentar de novo agora.";
const UNKNOWN_ID = "dd000000-0000-4000-8000-00000000ffff";
const LISTED_PLANS = [COLD_WAR, VARGAS_ERA, BRAZIL_EMPIRE];

// O relógio é falso: a resposta simulada, o intervalo de consulta e o prazo de desistência só
// andam quando o teste avança o tempo.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openPlan(planId: string) {
	const router = renderRouter(APP_DIRECTORY, {
		initialUrl: `/lesson-plans/${planId}`,
	});
	await router;
	// A sessão é lida do aparelho antes de qualquer tela aparecer.
	await advanceTime(0);
	return { router };
}

async function openLoadedPlan(plan: LessonPlan) {
	const opened = await openPlan(plan.id);
	await advanceTime(SIMULATED_RESPONSE_DELAY_MS);
	expect(screen.getByRole("header", { name: plan.title })).toBeOnTheScreen();
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

describe("lesson plan detail screen (mocked generation)", () => {
	let api: FakeApi;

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
		cacheList(LISTED_PLANS);
		await saveTokenPair(TOKEN_PAIR);
		jest.useFakeTimers();
	});

	afterEach(async () => {
		await cleanup();
		// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
		// temporizador de descarte pendurado e o Jest não termina.
		await queryClient.cancelQueries();
		jest.restoreAllMocks();
		jest.useRealTimers();
		queryClient.clear();
		onlineManager.setOnline(true);
		await clearTokenPair();
		await AsyncStorage.clear();
		// O detalhe é mockado: o plano nunca é consultado nem reenviado na API.
		for (const { id } of LISTED_PLANS) {
			expect(api.requestsTo("GET", lessonPlanPath(id))).toHaveLength(0);
			expect(
				api.requestsTo("POST", `${lessonPlanPath(id)}retry/`),
			).toHaveLength(0);
		}
	});

	describe("loading", () => {
		it("announces the loading until the plan arrives", async () => {
			await openPlan(COLD_WAR.id);

			expect(
				screen.getByRole("progressbar", { name: "Carregando plano de aula" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: COLD_WAR.title })).toBeNull();

			await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

			expect(
				screen.getByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("completed plan of the list", () => {
		it("shows the data of the card and the status in text", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(screen.getByText("Sociologia • Ensino Médio")).toBeOnTheScreen();
			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
		});

		it("shows the example content, saying that it is an example", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(screen.getByText(SAMPLE_NOTICE)).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Objetivos de aprendizagem" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Avaliação" }),
			).toBeOnTheScreen();
		});

		it("offers no generation action for a plan that is ready", async () => {
			await openLoadedPlan(COLD_WAR);

			expect(
				screen.queryByRole("button", { name: "Tentar novamente" }),
			).toBeNull();
			expect(screen.queryByRole("button", { name: "Atualizar" })).toBeNull();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
		});
	});

	describe("plan in generation", () => {
		it("says that IARA is preparing the plan, without the content", async () => {
			await openLoadedPlan(BRAZIL_EMPIRE);

			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByText(SAMPLE_NOTICE)).toBeNull();
		});

		it("asks for the status again every 3 seconds", async () => {
			const retrieve = jest.spyOn(mockedLessonPlanBackend, "retrieve");
			await openLoadedPlan(BRAZIL_EMPIRE);
			expect(retrieve).toHaveBeenCalledTimes(1);

			await advanceTime(POLLING_INTERVAL_MS);
			expect(retrieve).toHaveBeenCalledTimes(2);

			// O intervalo recomeça quando a resposta chega.
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS + POLLING_INTERVAL_MS);
			expect(retrieve).toHaveBeenCalledTimes(3);
		});

		it("gives up after about 3 minutes, changing the message and offering the reload", async () => {
			const retrieve = jest.spyOn(mockedLessonPlanBackend, "retrieve");
			await openLoadedPlan(BRAZIL_EMPIRE);

			await advanceTime(POLLING_GIVE_UP_AFTER_MS);
			const callsAtTheLimit = retrieve.mock.calls.length;
			await advanceTime(10 * POLLING_INTERVAL_MS);

			expect(screen.getByText(TAKING_TOO_LONG_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByText(GENERATING_MESSAGE)).toBeNull();
			expect(button("Atualizar")).toBeEnabled();
			expect(retrieve).toHaveBeenCalledTimes(callsAtTheLimit);
		});

		it("asks once more when Atualizar is pressed, showing progress meanwhile", async () => {
			const retrieve = jest.spyOn(mockedLessonPlanBackend, "retrieve");
			await openLoadedPlan(BRAZIL_EMPIRE);
			await advanceTime(POLLING_GIVE_UP_AFTER_MS + POLLING_INTERVAL_MS);
			const callsAtTheLimit = retrieve.mock.calls.length;

			await fireEvent.press(button("Atualizar"));
			expect(button("Atualizar")).toBeDisabled();
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

			expect(retrieve).toHaveBeenCalledTimes(callsAtTheLimit + 1);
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
			expect(screen.queryByText(SAMPLE_NOTICE)).toBeNull();
		});

		it("restarts the generation from Tentar novamente and follows it to the content", async () => {
			// O backend de mentira guarda na memória o plano que ele passa a gerar: o id próprio
			// impede que o plano reenviado aqui apareça em geração nos outros testes.
			const failedPlan = { ...VARGAS_ERA, id: "retried-on-the-detail-screen" };
			cacheList([failedPlan]);
			await openLoadedPlan(failedPlan);

			await fireEvent.press(button("Tentar novamente"));
			expect(button("Tentar novamente")).toBeDisabled();
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(screen.getByText(GENERATING_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByRole("alert")).toBeNull();

			await advanceTime(SIMULATED_COMPLETED_AFTER_MS + POLLING_INTERVAL_MS);

			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(screen.getByText(SAMPLE_NOTICE)).toBeOnTheScreen();
		});

		it("explains when the new attempt fails and keeps the retry button", async () => {
			jest.spyOn(mockedLessonPlanBackend, "retry").mockRejectedValue(
				new ApiError({
					code: "INTERNAL_ERROR",
					request: "POST /lesson-plans/{id}/retry/",
					status: 500,
					userMessage: RETRY_FAILED_MESSAGE,
				}),
			);
			await openLoadedPlan(VARGAS_ERA);

			await fireEvent.press(button("Tentar novamente"));
			await advanceTime(0);

			expect(screen.getByText(RETRY_FAILED_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(VARGAS_ERA.error_message)).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeEnabled();
		});
	});

	describe("plan that does not exist", () => {
		it("says that the plan was not found, with a way out", async () => {
			await openPlan(UNKNOWN_ID);
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS);

			const alert = screen.getByRole("alert");

			expect(alert).toHaveTextContent(NOT_FOUND_MESSAGE);
			expect(alert).not.toHaveTextContent(/404|NOT_FOUND/);
			expect(button("Tentar novamente")).toBeOnTheScreen();
			expect(button("Voltar")).toBeOnTheScreen();
		});
	});

	describe("offline", () => {
		it("says there is no connection when the plan is not cached", async () => {
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(screen.getByRole("alert")).toHaveTextContent(OFFLINE_MESSAGE);
		});

		it("opens the cached plan with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.lessonPlan(COLD_WAR.id), COLD_WAR);
			onlineManager.setOnline(false);
			await openPlan(COLD_WAR.id);

			expect(
				screen.getByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("retry without connection", () => {
		it("keeps Tentar novamente disabled for a cached failed plan, without retrying", async () => {
			const retry = jest.spyOn(mockedLessonPlanBackend, "retry");
			queryClient.setQueryData(queryKeys.lessonPlan(VARGAS_ERA.id), VARGAS_ERA);
			onlineManager.setOnline(false);
			await openPlan(VARGAS_ERA.id);

			await fireEvent.press(button("Tentar novamente"));

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeDisabled();
			expect(retry).not.toHaveBeenCalled();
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
