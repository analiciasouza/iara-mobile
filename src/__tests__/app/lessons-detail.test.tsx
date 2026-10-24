import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";

import { queryKeys } from "@/api/query-keys";
import type { Lesson } from "@/api/schedule";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { MODAL_CARD_BACKDROP_TEST_ID } from "@/components/ui/modal-card";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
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
	CANCELED_BIOLOGY,
	dayWindow,
	freezeDateAt,
	HISTORY,
	lessonPath,
	PHILOSOPHY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	serveLessonPlans,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const MODAL_HOST = "Modal";
const SCREEN_TITLE = "Dados da Aula";
const CANCEL_SCREEN_TITLE = "Cancelar Aula";
const EDIT_LABEL = "Editar aula";
const CHANGE_PLAN_LABEL = "Trocar Plano";
const LINK_PLAN_LABEL = "Vincular Plano";
const UNLINK_LABEL = "Desvincular";
const CANCEL_LINK_LABEL = "Cancelar esta aula";
const CONFIRM_CANCEL_LABEL = "Ok, Cancelar aula.";
const KEEP_LESSON_LABEL = "Manter aula";
const NO_PLAN_MESSAGE = "Nenhum plano de aula vinculado.";
const UNLINK_NOTICE =
	"Desvincular retira a associação desta aula específica sem apagar nada do seu acervo.";
const CANCEL_TITLE = "Tem certeza que deseja cancelar esta aula?";
const CANCEL_MESSAGE =
	"Esta ação cancelará a ocorrência na agenda. O plano de aula associado permanecerá preservado.";
const PLAN_LINKED_MESSAGE = "Plano de aula vinculado.";
const PLAN_UNLINKED_MESSAGE = "Plano de aula desvinculado.";
const LESSON_CANCELED_MESSAGE = "Aula cancelada.";
const UPDATE_FAILED_MESSAGE = "Não foi possível alterar a aula agora.";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";
const NOT_FOUND_MESSAGE = "Aula não encontrada.";
const UNKNOWN_ID = "ee000000-0000-4000-8000-00000000ffff";

type HostElement = ReturnType<typeof screen.getByRole>;

function lessonUrl(lesson: Pick<Lesson, "id">) {
	return `/lesson-plans/lessons/${lesson.id}`;
}

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openLesson(lesson: Pick<Lesson, "id">) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: lessonUrl(lesson) });
	await router;
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

async function openLoadedLesson(lesson: Lesson) {
	const opened = await openLesson(lesson);
	await screen.findByRole("header", { name: lesson.title });
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function queryButton(name: string) {
	return screen.queryByRole("button", { name });
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

async function openPlanList(openLabel = CHANGE_PLAN_LABEL) {
	await fireEvent.press(button(openLabel));
	await screen.findAllByRole("radio");
}

async function choosePlan(title: string, openLabel = CHANGE_PLAN_LABEL) {
	await openPlanList(openLabel);
	await fireEvent.press(screen.getByRole("radio", { name: title }));
}

async function askToCancel() {
	await fireEvent.press(button(CANCEL_LINK_LABEL));
	await screen.findByRole("header", { name: CANCEL_TITLE });
}

describe("lesson data screen", () => {
	let api: FakeApi;

	function patchRequests(lesson: Lesson) {
		return api.requestsTo("PATCH", lessonPath(lesson.id));
	}

	// O backend de mentira aceita a alteração e passa a devolver a aula já alterada.
	function acceptPatch(lesson: Lesson, changed: Partial<Lesson>) {
		api.on("PATCH", lessonPath(lesson.id), () => {
			// A API devolve o objeto inteiro, já alterado.
			const updated = { ...lesson, ...changed };
			serveLessons(api, [updated]);
			return { status: 200, body: updated };
		});
	}

	function holdPatch(lesson: Lesson) {
		const gate = deferred<FakeApiResponse>();
		api.on("PATCH", lessonPath(lesson.id), () => gate.promise);
		return gate;
	}

	function rejectPatch(lesson: Lesson) {
		api.on("PATCH", lessonPath(lesson.id), () =>
			errorResponse(500, "INTERNAL_ERROR", UPDATE_FAILED_MESSAGE),
		);
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveLessons(api);
		serveLessonPlans(api, [COLD_WAR, ETHICS]);
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
		// temporizador de descarte pendurado e o Jest não termina.
		await queryClient.cancelQueries();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
		jest.useRealTimers();
		// A exclusão de aula está fora desta fase: nenhuma ação da tela a dispara.
		expect(
			(globalThis.fetch as jest.Mock).mock.calls.filter(
				([, init]) => init?.method === "DELETE",
			),
		).toHaveLength(0);
	});

	describe("loading", () => {
		it("announces the loading until the lesson arrives", async () => {
			const lessonGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPath(PHILOSOPHY.id), () => lessonGate.promise);
			await openLesson(PHILOSOPHY);

			expect(
				await screen.findByRole("progressbar", { name: "Carregando aula" }),
			).toBeOnTheScreen();

			await act(async () =>
				lessonGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			expect(
				await screen.findByRole("header", { name: PHILOSOPHY.title }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("shows the lesson in read-only fields, in local time", async () => {
			await openLoadedLesson(PHILOSOPHY);

			expect(
				screen.getByRole("header", {
					name: "Informações Básicas, obrigatório",
				}),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText("Nome da disciplina: Filosofia"),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText("Turma: 3º Médio B • Sala 14"),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText("Data da aula: 14/09/2026"),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("Hora de Início: 07:30")).toBeOnTheScreen();
			expect(screen.getByLabelText("Hora de Término: 09:10")).toBeOnTheScreen();
		});

		it("shows only the class when the lesson has no room", async () => {
			const withoutRoom = { ...PHILOSOPHY, location: "" };
			serveLessons(api, [withoutRoom]);
			await openLoadedLesson(withoutRoom);

			expect(screen.getByLabelText("Turma: 3º Médio B")).toBeOnTheScreen();
		});

		it("shows once the class an older lesson kept in the room field", async () => {
			const olderLesson = {
				...PHILOSOPHY,
				class_group: "",
				location: "3º Médio B • Sala 14",
			};
			serveLessons(api, [olderLesson]);
			await openLoadedLesson(olderLesson);

			expect(
				screen.getByLabelText("Turma: 3º Médio B • Sala 14"),
			).toBeOnTheScreen();
		});

		it("shows the linked plan by its title, with the notice and the two actions", async () => {
			await openLoadedLesson(PHILOSOPHY);

			expect(
				screen.getByRole("header", { name: "Plano Vinculado" }),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText(`Plano de aula: ${ETHICS.title}`),
			).toBeOnTheScreen();
			expect(screen.getByText(UNLINK_NOTICE)).toBeOnTheScreen();
			expect(button(CHANGE_PLAN_LABEL)).toBeEnabled();
			expect(button(UNLINK_LABEL)).toBeEnabled();
			expect(queryButton(LINK_PLAN_LABEL)).toBeNull();
		});

		it("offers the pencil and the cancel link, and nothing about deleting", async () => {
			await openLoadedLesson(PHILOSOPHY);

			expect(button(EDIT_LABEL)).toBeOnTheScreen();
			expect(button(CANCEL_LINK_LABEL)).toBeOnTheScreen();
			expect(screen.queryByText(/Excluir/)).toBeNull();
			expect(screen.queryByText("Cancelada")).toBeNull();
		});

		it("does not call the detail of the lesson plan", async () => {
			await openLoadedLesson(PHILOSOPHY);

			expect(api.requestsTo("GET", `/lesson-plans/${ETHICS.id}/`)).toHaveLength(
				0,
			);
		});

		it("says the plan is unavailable when it is not among the loaded plans", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			await openLoadedLesson(PHILOSOPHY);

			expect(
				screen.getByLabelText("Plano de aula: Plano de aula indisponível"),
			).toBeOnTheScreen();
			expect(button(CHANGE_PLAN_LABEL)).toBeOnTheScreen();
			expect(button(UNLINK_LABEL)).toBeOnTheScreen();
		});
	});

	describe("lesson without plan", () => {
		it("says no plan is linked and offers only Vincular Plano", async () => {
			await openLoadedLesson(HISTORY);

			expect(screen.getByText(NO_PLAN_MESSAGE)).toBeOnTheScreen();
			expect(button(LINK_PLAN_LABEL)).toBeEnabled();
			expect(queryButton(UNLINK_LABEL)).toBeNull();
			expect(queryButton(CHANGE_PLAN_LABEL)).toBeNull();
			expect(screen.queryByText(UNLINK_NOTICE)).toBeNull();
		});

		it("links the plan chosen in the same list of Trocar Plano", async () => {
			acceptPatch(HISTORY, { lesson_plan: COLD_WAR.id });
			await openLoadedLesson(HISTORY);

			await choosePlan(COLD_WAR.title, LINK_PLAN_LABEL);

			expect(
				await screen.findByLabelText(`Plano de aula: ${COLD_WAR.title}`),
			).toBeOnTheScreen();
			expect(patchRequests(HISTORY)).toHaveLength(1);
			expect(patchRequests(HISTORY)[0].body).toEqual({
				lesson_plan_id: COLD_WAR.id,
			});
			expect(
				screen.getByRole("alert", { name: PLAN_LINKED_MESSAGE }),
			).toBeOnTheScreen();
			expect(button(UNLINK_LABEL)).toBeOnTheScreen();
		});

		it("says there is no plan to link when the teacher has none", async () => {
			serveLessonPlans(api, []);
			await openLoadedLesson(HISTORY);

			await fireEvent.press(button(LINK_PLAN_LABEL));

			expect(
				await screen.findByText("Você ainda não tem planos de aula."),
			).toBeOnTheScreen();
			expect(screen.queryAllByRole("radio")).toHaveLength(0);
		});
	});

	describe("Trocar Plano", () => {
		it("opens the list of plans with the linked one marked", async () => {
			await openLoadedLesson(PHILOSOPHY);

			await openPlanList();

			expect(
				screen
					.getAllByRole("radio")
					.map((plan) => plan.props.accessibilityLabel),
			).toEqual([COLD_WAR.title, ETHICS.title]);
			expect(screen.getByRole("radio", { checked: true })).toHaveProp(
				"accessibilityLabel",
				ETHICS.title,
			);
		});

		it("sends the chosen plan and shows it as the linked one", async () => {
			acceptPatch(PHILOSOPHY, { lesson_plan: COLD_WAR.id });
			await openLoadedLesson(PHILOSOPHY);

			await choosePlan(COLD_WAR.title);

			expect(
				await screen.findByLabelText(`Plano de aula: ${COLD_WAR.title}`),
			).toBeOnTheScreen();
			expect(patchRequests(PHILOSOPHY)[0].body).toEqual({
				lesson_plan_id: COLD_WAR.id,
			});
			expect(screen.queryAllByRole("radio")).toHaveLength(0);
			expect(
				screen.getByRole("alert", { name: PLAN_LINKED_MESSAGE }),
			).toBeOnTheScreen();
		});

		it("sends nothing when the plan already linked is chosen", async () => {
			await openLoadedLesson(PHILOSOPHY);

			await choosePlan(ETHICS.title);

			expect(screen.queryAllByRole("radio")).toHaveLength(0);
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("sends nothing when the list is closed without a choice", async () => {
			await openLoadedLesson(PHILOSOPHY);
			await openPlanList();

			await fireEvent.press(
				screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
					includeHiddenElements: true,
				}),
			);

			expect(screen.queryAllByRole("radio")).toHaveLength(0);
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("shows progress on the button and holds the other actions while sending", async () => {
			const patchGate = holdPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);

			await choosePlan(COLD_WAR.title);

			await waitFor(() => expect(button(CHANGE_PLAN_LABEL)).toBeBusy());
			expect(button(UNLINK_LABEL)).toBeDisabled();
			expect(button(UNLINK_LABEL)).not.toBeBusy();
			expect(button(CANCEL_LINK_LABEL)).toBeDisabled();

			await act(async () =>
				patchGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			await waitFor(() => expect(button(CHANGE_PLAN_LABEL)).toBeEnabled());
		});

		it("shows the backend message and keeps the plan when the change fails", async () => {
			rejectPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);

			await choosePlan(COLD_WAR.title);

			expect(
				await screen.findByRole("alert", { name: UPDATE_FAILED_MESSAGE }),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText(`Plano de aula: ${ETHICS.title}`),
			).toBeOnTheScreen();
			expect(button(CHANGE_PLAN_LABEL)).toBeEnabled();
		});
	});

	describe("Desvincular", () => {
		it("removes the plan right away, without a confirmation", async () => {
			acceptPatch(PHILOSOPHY, { lesson_plan: null });
			await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(UNLINK_LABEL));

			expect(await screen.findByText(NO_PLAN_MESSAGE)).toBeOnTheScreen();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(1);
			expect(patchRequests(PHILOSOPHY)[0].body).toEqual({
				lesson_plan_id: null,
			});
			expect(
				screen.getByRole("alert", { name: PLAN_UNLINKED_MESSAGE }),
			).toBeOnTheScreen();
		});

		it("offers Vincular Plano, and no longer Desvincular, once the plan is removed", async () => {
			acceptPatch(PHILOSOPHY, { lesson_plan: null });
			await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(UNLINK_LABEL));

			expect(
				await screen.findByRole("button", { name: LINK_PLAN_LABEL }),
			).toBeEnabled();
			expect(queryButton(UNLINK_LABEL)).toBeNull();
			expect(screen.queryByText(UNLINK_NOTICE)).toBeNull();
		});

		it("shows progress on its own button while sending", async () => {
			const patchGate = holdPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(UNLINK_LABEL));

			await waitFor(() => expect(button(UNLINK_LABEL)).toBeBusy());
			expect(button(CHANGE_PLAN_LABEL)).toBeDisabled();
			expect(button(CHANGE_PLAN_LABEL)).not.toBeBusy();

			await act(async () =>
				patchGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			await waitFor(() => expect(button(UNLINK_LABEL)).toBeEnabled());
		});

		it("says there is no connection and keeps the plan when the network fails", async () => {
			api.failNetwork("PATCH", lessonPath(PHILOSOPHY.id));
			await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(UNLINK_LABEL));

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText(`Plano de aula: ${ETHICS.title}`),
			).toBeOnTheScreen();
			expect(button(UNLINK_LABEL)).toBeEnabled();
		});

		it("clears the previous result when another action starts", async () => {
			rejectPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);
			await fireEvent.press(button(UNLINK_LABEL));
			await screen.findByRole("alert", { name: UPDATE_FAILED_MESSAGE });
			acceptPatch(PHILOSOPHY, { lesson_plan: null });

			await fireEvent.press(button(UNLINK_LABEL));

			expect(
				await screen.findByRole("alert", { name: PLAN_UNLINKED_MESSAGE }),
			).toBeOnTheScreen();
			expect(
				screen.queryByRole("alert", { name: UPDATE_FAILED_MESSAGE }),
			).toBeNull();
		});
	});

	describe("cancel", () => {
		it("asks for confirmation with the texts of the design, already corrected", async () => {
			await openLoadedLesson(PHILOSOPHY);

			await askToCancel();

			expect(screen.getByText(CANCEL_MESSAGE)).toBeOnTheScreen();
			expect(button(CONFIRM_CANCEL_LABEL)).toHaveProp(
				"className",
				expect.stringContaining("bg-destructive"),
			);
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("names the header Cancelar Aula while the confirmation is open", async () => {
			await openLoadedLesson(PHILOSOPHY);

			await askToCancel();

			expect(
				screen.getByRole("header", {
					name: CANCEL_SCREEN_TITLE,
					includeHiddenElements: true,
				}),
			).toBeOnTheScreen();
		});

		it("cancels nothing when the confirmation is dismissed", async () => {
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(KEEP_LESSON_LABEL));

			expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull();
			expect(
				screen.getByRole("header", { name: SCREEN_TITLE }),
			).toBeOnTheScreen();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("closes the confirmation on the Android back button", async () => {
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent(
				modalAround(button(CONFIRM_CANCEL_LABEL)),
				"requestClose",
			);

			expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("cancels the lesson and stays on its data, now marked as canceled", async () => {
			acceptPatch(PHILOSOPHY, { is_canceled: true });
			const { router } = await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));

			expect(await screen.findByText("Cancelada")).toBeOnTheScreen();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(1);
			expect(patchRequests(PHILOSOPHY)[0].body).toEqual({ is_canceled: true });
			expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull();
			expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY));
			expect(
				screen.getByRole("alert", { name: LESSON_CANCELED_MESSAGE }),
			).toBeOnTheScreen();
		});

		it("takes the actions away once the lesson is canceled, keeping the plan on the screen", async () => {
			acceptPatch(PHILOSOPHY, { is_canceled: true });
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));
			await screen.findByText("Cancelada");

			expect(queryButton(EDIT_LABEL)).toBeNull();
			expect(queryButton(CHANGE_PLAN_LABEL)).toBeNull();
			expect(queryButton(UNLINK_LABEL)).toBeNull();
			expect(queryButton(CANCEL_LINK_LABEL)).toBeNull();
			expect(
				screen.getByLabelText(`Plano de aula: ${ETHICS.title}`),
			).toBeOnTheScreen();
		});

		it("shows progress while canceling and does not let the confirmation be closed", async () => {
			const patchGate = holdPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));

			await waitFor(() => expect(button(CONFIRM_CANCEL_LABEL)).toBeBusy());
			await fireEvent.press(button(KEEP_LESSON_LABEL));
			expect(
				screen.getByRole("header", { name: CANCEL_TITLE }),
			).toBeOnTheScreen();
			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));
			expect(patchRequests(PHILOSOPHY)).toHaveLength(1);

			await act(async () =>
				patchGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			await waitFor(() =>
				expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull(),
			);
		});

		it("closes the confirmation and shows the backend message when the cancel fails", async () => {
			rejectPatch(PHILOSOPHY);
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));

			expect(
				await screen.findByRole("alert", { name: UPDATE_FAILED_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull();
			expect(screen.queryByText("Cancelada")).toBeNull();
			expect(button(CANCEL_LINK_LABEL)).toBeEnabled();
			expect(button(EDIT_LABEL)).toBeOnTheScreen();
		});

		it("says there is no connection when the cancel is sent without network", async () => {
			api.failNetwork("PATCH", lessonPath(PHILOSOPHY.id));
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.queryByText("Cancelada")).toBeNull();
		});
	});

	describe("canceled lesson", () => {
		it("stays visible with the mark in text and without any action", async () => {
			await openLoadedLesson(CANCELED_BIOLOGY);

			expect(screen.getByText("Cancelada")).toBeOnTheScreen();
			expect(
				screen.getByLabelText("Nome da disciplina: Biologia"),
			).toBeOnTheScreen();
			expect(screen.getByText(NO_PLAN_MESSAGE)).toBeOnTheScreen();
			expect(queryButton(EDIT_LABEL)).toBeNull();
			expect(queryButton(LINK_PLAN_LABEL)).toBeNull();
			expect(queryButton(CHANGE_PLAN_LABEL)).toBeNull();
			expect(queryButton(UNLINK_LABEL)).toBeNull();
			expect(queryButton(CANCEL_LINK_LABEL)).toBeNull();
		});
	});

	describe("error", () => {
		it("says the lesson was not found and loads it when the retry works", async () => {
			api.on("GET", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE),
			);
			await openLesson({ id: UNKNOWN_ID });
			expect(await screen.findByRole("alert")).toHaveTextContent(
				NOT_FOUND_MESSAGE,
			);
			api.on("GET", lessonPath(UNKNOWN_ID), () => ({
				status: 200,
				body: { ...HISTORY, id: UNKNOWN_ID },
			}));

			await fireEvent.press(button("Tentar novamente"));

			expect(
				await screen.findByRole("header", { name: HISTORY.title }),
			).toBeOnTheScreen();
		});

		it("shows the error when the lesson plans cannot be loaded", async () => {
			api.on("GET", "/lesson-plans/?page=1", () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openLesson(PHILOSOPHY);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso aos planos.",
			);
			expect(queryButton(CANCEL_LINK_LABEL)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.on("GET", lessonPath(PHILOSOPHY.id), () => ({
				status: 500,
				body: "boom",
			}));
			await openLesson(PHILOSOPHY);

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/500|UNEXPECTED_RESPONSE|INTERNAL/);
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openLesson(PHILOSOPHY);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(api.requestsTo("GET", lessonPath(PHILOSOPHY.id))).toHaveLength(0);
		});

		it("opens the lesson from the cached list with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
			]);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
			onlineManager.setOnline(false);
			await openLoadedLesson(PHILOSOPHY);

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(
				screen.getByLabelText(`Plano de aula: ${ETHICS.title}`),
			).toBeOnTheScreen();
		});
	});

	describe("actions without connection", () => {
		function cacheLessonsAndPlans() {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
				HISTORY,
			]);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		}

		it("disables Trocar Plano, Desvincular and Cancelar esta aula, without sending anything", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLesson(PHILOSOPHY);

			for (const label of [
				CHANGE_PLAN_LABEL,
				UNLINK_LABEL,
				CANCEL_LINK_LABEL,
			]) {
				await fireEvent.press(button(label));
				expect(button(label)).toBeDisabled();
			}

			expect(screen.queryAllByRole("radio")).toHaveLength(0);
			expect(screen.queryByRole("header", { name: CANCEL_TITLE })).toBeNull();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("disables Vincular Plano of a lesson without plan", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLesson(HISTORY);

			await fireEvent.press(button(LINK_PLAN_LABEL));

			expect(button(LINK_PLAN_LABEL)).toBeDisabled();
			expect(screen.queryAllByRole("radio")).toHaveLength(0);
			expect(patchRequests(HISTORY)).toHaveLength(0);
		});

		it("still opens the edition from the pencil", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			const { router } = await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(EDIT_LABEL));

			expect(router.getPathname()).toBe(`${lessonUrl(PHILOSOPHY)}/edit`);
		});

		it("disables the confirmation when the connection drops with it open", async () => {
			await openLoadedLesson(PHILOSOPHY);
			await askToCancel();

			await act(async () => onlineManager.setOnline(false));
			await fireEvent.press(button(CONFIRM_CANCEL_LABEL));

			expect(button(CONFIRM_CANCEL_LABEL)).toBeDisabled();
			expect(button(KEEP_LESSON_LABEL)).toBeEnabled();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("enables the actions again when the connection is back", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLesson(PHILOSOPHY);

			await act(async () => onlineManager.setOnline(true));

			expect(button(CHANGE_PLAN_LABEL)).toBeEnabled();
			expect(button(UNLINK_LABEL)).toBeEnabled();
			expect(button(CANCEL_LINK_LABEL)).toBeEnabled();
		});
	});

	describe("navigation", () => {
		it("opens the edition of the lesson from the pencil", async () => {
			const { router } = await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button(EDIT_LABEL));

			expect(router.getPathname()).toBe(`${lessonUrl(PHILOSOPHY)}/edit`);
			expect(
				(await screen.findAllByRole("header", { name: "Editar Aula" })).length,
			).toBeGreaterThan(0);
		});

		it("goes back to Minhas Aulas, where the lesson was opened", async () => {
			const router = renderRouter(APP_DIRECTORY, {
				initialUrl: "/lesson-plans/lessons",
			});
			await router;
			await fireEvent.press(
				await screen.findByRole("link", { name: /^Filosofia,/ }),
			);
			await screen.findByRole("header", { name: SCREEN_TITLE });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans/lessons");
			expect(
				await screen.findByRole("header", { name: "Minhas aulas hoje" }),
			).toBeOnTheScreen();
		});

		it("goes back to Planos de Aula when the lesson was opened straight from a link", async () => {
			const { router } = await openLoadedLesson(PHILOSOPHY);

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});
	});
});
