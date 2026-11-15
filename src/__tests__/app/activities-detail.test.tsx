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
import type { Activity } from "@/api/schedule";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	activitiesPagePath,
	activityPath,
	EXERCISES,
	PARENTS_MEETING,
	READING,
	serveActivities,
} from "@/test-support/activity-fixtures";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	freezeDateAt,
	HISTORY,
	lessonListRequests,
	lessonPath,
	PHILOSOPHY,
	serveLessons,
} from "@/test-support/lesson-fixtures";

const APP_DIRECTORY = "./src/app";
const ACTIVITIES_URL = "/lesson-plans/activities";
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
const HEADER_TITLE = "Atividades";
const DONE_OPTION = "Concluída";
const NOT_DONE_OPTION = "Marcar como não concluída";
const DONE_MESSAGE = "Atividade marcada como concluída.";
const NOT_DONE_MESSAGE = "Atividade marcada como não concluída.";
const DELETE_TITLE = "Excluir esta atividade?";
const DELETE_MESSAGE = "Essa ação não pode ser desfeita.";
const REMINDER_ON_LABEL = "Lembrete 30 minutos antes";
const REMINDER_OFF_LABEL = "Ativar lembrete";
const REMINDER_DISABLED_TITLE = "Lembrete desativado";
const REMINDER_TITLE = "Lembrete ativado!";
const REMINDER_MESSAGE =
	"Esta atividade possui horário definido e receberá um lembrete no dia e hora programados.";
const UPDATE_FAILED_MESSAGE = "Não foi possível alterar a atividade agora.";
const DELETE_FAILED_MESSAGE = "Não foi possível excluir a atividade agora.";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";
const NOT_FOUND_MESSAGE = "Atividade não encontrada.";
const UNKNOWN_ID = "aa000000-0000-4000-8000-00000000ffff";

type HostElement = ReturnType<typeof screen.getByRole>;

function activityUrl(activity: Pick<Activity, "id">) {
	return `${ACTIVITIES_URL}/${activity.id}`;
}

async function openActivity(activity: Pick<Activity, "id">) {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: activityUrl(activity),
	});
	await screen.findByRole("header", { name: HEADER_TITLE });
	return { router };
}

async function openLoadedActivity(activity: Activity) {
	const opened = await openActivity(activity);
	await screen.findByRole("header", { name: activity.title });
	return opened;
}

// Abre a lista e, dela, o detalhe: é o caminho comum, com a lista por baixo na pilha.
async function openFromList(activity: Activity) {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: ACTIVITIES_URL,
	});
	await fireEvent.press(
		await screen.findByRole("link", {
			name: new RegExp(`^${activity.title},`),
		}),
	);
	await screen.findByRole("header", { name: activity.title });
	return { router };
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function reminderSwitch(name: string) {
	return screen.getByRole("switch", { name });
}

function statusOption(name: string) {
	return screen.getByRole("radio", { name });
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

async function askToDelete() {
	await fireEvent.press(button("Excluir"));
	await screen.findByRole("header", { name: DELETE_TITLE });
}

function isInsideModal(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return true;
		}
	}
	return false;
}

// A barra de ações também tem um "Excluir": o da confirmação é o que está dentro do modal.
function confirmDeleteButton() {
	const [confirmButton] = screen
		.getAllByRole("button", { name: "Excluir" })
		.filter(isInsideModal);
	if (!confirmButton) {
		throw new Error("The confirmation is not open");
	}
	return confirmButton;
}

describe("activity detail screen", () => {
	let api: FakeApi;

	function patchRequests(activity: Activity) {
		return api.requestsTo("PATCH", activityPath(activity.id));
	}

	function deleteRequests(activity: Activity) {
		return api.requestsTo("DELETE", activityPath(activity.id));
	}

	// O backend de mentira aceita a alteração e passa a devolver a atividade já alterada.
	function acceptPatch(activity: Activity, changed: Partial<Activity>) {
		api.on("PATCH", activityPath(activity.id), () => {
			// A API devolve o objeto inteiro, já alterado.
			const updated = { ...activity, ...changed };
			serveActivities(api, [updated]);
			return { status: 200, body: updated };
		});
	}

	function acceptDelete(activity: Activity, remaining: Activity[]) {
		api.on("DELETE", activityPath(activity.id), () => {
			serveActivities(api, remaining);
			return { status: 204 };
		});
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveActivities(api);
		serveLessons(api, [PHILOSOPHY, HISTORY]);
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
	});

	describe("loading", () => {
		it("announces the loading until the activity arrives", async () => {
			const activityGate = deferred<FakeApiResponse>();
			api.on("GET", activityPath(READING.id), () => activityGate.promise);
			await openActivity(READING);

			expect(
				await screen.findByRole("progressbar", {
					name: "Carregando atividade",
				}),
			).toBeOnTheScreen();

			await act(async () =>
				activityGate.resolve({ status: 200, body: READING }),
			);

			expect(
				await screen.findByRole("header", { name: READING.title }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("shows the title, the lesson and class, the time, the type chip and the description", async () => {
			await openLoadedActivity(READING);

			expect(
				screen.getByText("História – 2º Médio A • Sala 3"),
			).toBeOnTheScreen();
			expect(screen.getByText("Hoje, 10:00")).toBeOnTheScreen();
			expect(screen.getByText("Com aula")).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Descrição" }),
			).toBeOnTheScreen();
			expect(screen.getByText(READING.description)).toBeOnTheScreen();
		});

		it("marks the pending status and offers the three actions of the design", async () => {
			await openLoadedActivity(READING);

			expect(statusOption(DONE_OPTION)).not.toBeChecked();
			expect(statusOption(NOT_DONE_OPTION)).toBeChecked();
			expect(button("Editar")).toBeEnabled();
			expect(button("Excluir")).toBeEnabled();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeEnabled();
		});

		it("marks a done activity as Concluída", async () => {
			await openLoadedActivity(EXERCISES);

			expect(statusOption(DONE_OPTION)).toBeChecked();
			expect(statusOption(NOT_DONE_OPTION)).not.toBeChecked();
		});

		it("says Avulsa, in the line and in the chip, for an activity without lesson", async () => {
			await openLoadedActivity(PARENTS_MEETING);

			expect(screen.getAllByText("Avulsa")).toHaveLength(2);
			expect(screen.getByText("Amanhã, 16:00")).toBeOnTheScreen();
		});

		it("asks the API for the linked lesson by id, and never for a list of lessons", async () => {
			await openLoadedActivity(READING);

			expect(
				screen.getByText("História – 2º Médio A • Sala 3"),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(1);
			expect(lessonListRequests(api)).toHaveLength(0);
		});

		it("asks for no lesson for an activity without lesson", async () => {
			await openLoadedActivity(PARENTS_MEETING);

			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(0);
			expect(api.requestsTo("GET", lessonPath(PHILOSOPHY.id))).toHaveLength(0);
		});

		it("opens straight from the list, without asking the API for the activity", async () => {
			await openFromList(EXERCISES);

			expect(api.requestsTo("GET", activityPath(EXERCISES.id))).toHaveLength(0);
		});
	});

	describe("done status", () => {
		it("marks the activity as done and shows it", async () => {
			acceptPatch(READING, { is_done: true });
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(DONE_OPTION));

			expect(
				await screen.findByRole("alert", { name: DONE_MESSAGE }),
			).toBeOnTheScreen();
			expect(patchRequests(READING)).toHaveLength(1);
			expect(patchRequests(READING)[0].body).toEqual({ is_done: true });
			await waitFor(() => expect(statusOption(DONE_OPTION)).toBeChecked());
		});

		it("undoes the conclusion of a done activity", async () => {
			acceptPatch(EXERCISES, { is_done: false });
			await openLoadedActivity(EXERCISES);

			await fireEvent.press(statusOption(NOT_DONE_OPTION));

			expect(
				await screen.findByRole("alert", { name: NOT_DONE_MESSAGE }),
			).toBeOnTheScreen();
			expect(patchRequests(EXERCISES)[0].body).toEqual({ is_done: false });
			await waitFor(() => expect(statusOption(NOT_DONE_OPTION)).toBeChecked());
		});

		it("sends nothing when the status already marked is pressed", async () => {
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(NOT_DONE_OPTION));

			expect(patchRequests(READING)).toHaveLength(0);
			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("shows progress on the option sent and holds the other actions", async () => {
			const patchGate = deferred<FakeApiResponse>();
			api.on("PATCH", activityPath(READING.id), () => patchGate.promise);
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(DONE_OPTION));

			await waitFor(() => expect(statusOption(DONE_OPTION)).toBeBusy());
			expect(statusOption(NOT_DONE_OPTION)).not.toBeBusy();
			expect(statusOption(NOT_DONE_OPTION)).toBeDisabled();
			expect(button("Editar")).toBeDisabled();
			expect(button("Excluir")).toBeDisabled();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeDisabled();

			await act(async () => patchGate.resolve({ status: 200, body: READING }));

			await waitFor(() => expect(statusOption(DONE_OPTION)).not.toBeBusy());
			expect(button("Excluir")).toBeEnabled();
		});

		it("shows the backend message and keeps the status when the change fails", async () => {
			api.on("PATCH", activityPath(READING.id), () =>
				errorResponse(500, "INTERNAL_ERROR", UPDATE_FAILED_MESSAGE),
			);
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(DONE_OPTION));

			expect(
				await screen.findByRole("alert", { name: UPDATE_FAILED_MESSAGE }),
			).toBeOnTheScreen();
			expect(statusOption(NOT_DONE_OPTION)).toBeChecked();
		});

		it("says there is no connection when the change is sent without network", async () => {
			api.failNetwork("PATCH", activityPath(READING.id));
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(DONE_OPTION));

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
		});
	});

	describe("delete", () => {
		it("asks for confirmation with the texts of the design", async () => {
			await openLoadedActivity(READING);

			await askToDelete();

			expect(screen.getByText(DELETE_MESSAGE)).toBeOnTheScreen();
			expect(button("Cancelar")).toHaveProp(
				"className",
				expect.stringContaining("bg-neutral"),
			);
			expect(confirmDeleteButton()).toHaveProp(
				"className",
				expect.stringContaining("bg-destructive"),
			);
			expect(deleteRequests(READING)).toHaveLength(0);
		});

		it("deletes nothing when the confirmation is cancelled", async () => {
			await openLoadedActivity(READING);
			await askToDelete();

			await fireEvent.press(button("Cancelar"));

			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(deleteRequests(READING)).toHaveLength(0);
		});

		it("closes the confirmation on the Android back button", async () => {
			await openLoadedActivity(READING);
			await askToDelete();

			await fireEvent(modalAround(confirmDeleteButton()), "requestClose");

			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(deleteRequests(READING)).toHaveLength(0);
		});

		it("deletes the activity and goes back to the list, already without it", async () => {
			acceptDelete(READING, [EXERCISES, PARENTS_MEETING]);
			const { router } = await openFromList(READING);
			await askToDelete();

			await fireEvent.press(confirmDeleteButton());

			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));
			expect(deleteRequests(READING)).toHaveLength(1);
			await waitFor(() =>
				expect(
					screen.queryByRole("link", {
						name: new RegExp(`^${READING.title},`),
					}),
				).toBeNull(),
			);
			expect(
				screen.getByRole("link", { name: new RegExp(`^${EXERCISES.title},`) }),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(0);
		});

		it("goes to the list when the activity was opened straight from a link", async () => {
			acceptDelete(READING, [EXERCISES]);
			const { router } = await openLoadedActivity(READING);
			const detailRequests = api.requestsTo(
				"GET",
				activityPath(READING.id),
			).length;
			await askToDelete();

			await fireEvent.press(confirmDeleteButton());

			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));
			expect(
				await screen.findByRole("header", { name: "Minhas atividades" }),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(
				detailRequests,
			);
		});

		it("shows progress while deleting and does not let the confirmation be closed", async () => {
			const deleteGate = deferred<FakeApiResponse>();
			api.on("DELETE", activityPath(READING.id), () => deleteGate.promise);
			const { router } = await openLoadedActivity(READING);
			await askToDelete();

			await fireEvent.press(confirmDeleteButton());

			await waitFor(() => expect(confirmDeleteButton()).toBeBusy());
			await fireEvent.press(button("Cancelar"));
			await fireEvent(modalAround(confirmDeleteButton()), "requestClose");
			expect(
				screen.getByRole("header", { name: DELETE_TITLE }),
			).toBeOnTheScreen();
			await fireEvent.press(confirmDeleteButton());
			expect(deleteRequests(READING)).toHaveLength(1);

			await act(async () => deleteGate.resolve({ status: 204 }));

			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));
		});

		it("closes the confirmation and shows the backend message when the deletion fails", async () => {
			api.on("DELETE", activityPath(READING.id), () =>
				errorResponse(500, "INTERNAL_ERROR", DELETE_FAILED_MESSAGE),
			);
			const { router } = await openLoadedActivity(READING);
			await askToDelete();

			await fireEvent.press(confirmDeleteButton());

			expect(
				await screen.findByRole("alert", { name: DELETE_FAILED_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(router.getPathname()).toBe(activityUrl(READING));
			expect(button("Excluir")).toBeEnabled();
		});

		it("says there is no connection when the deletion is sent without network", async () => {
			api.failNetwork("DELETE", activityPath(READING.id));
			await openLoadedActivity(READING);
			await askToDelete();

			await fireEvent.press(confirmDeleteButton());

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
		});
	});

	describe("reminder", () => {
		const READING_WITHOUT_REMINDER = { ...READING, reminder_enabled: false };

		function holdReminderPatch() {
			const gate = deferred<FakeApiResponse>();
			api.on("PATCH", activityPath(READING.id), () => gate.promise);
			return gate;
		}

		function rejectReminderPatch(response: FakeApiResponse) {
			api.on("PATCH", activityPath(READING.id), () => response);
		}

		it("shows the reminder on as Lembrete with the default lead, checked", async () => {
			await openLoadedActivity(READING);

			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeEnabled();
			expect(
				screen.queryByRole("switch", { name: REMINDER_OFF_LABEL }),
			).toBeNull();
		});

		it.each([
			[60, "Lembrete 1 hora antes"],
			[1440, "Lembrete 1 dia antes"],
			[4320, "Lembrete 3 dias antes"],
			[10080, "Lembrete 7 dias antes"],
		] as const)(
			"shows a lead of %i minutes as %s",
			async (leadMinutes, label) => {
				const withLead: Activity = {
					...READING,
					reminder_lead_minutes: leadMinutes,
				};
				serveActivities(api, [withLead]);
				await openLoadedActivity(withLead);

				expect(reminderSwitch(label)).toBeChecked();
			},
		);

		it("keeps Ativar lembrete when the reminder is off, whatever the lead", async () => {
			const offWithLead: Activity = {
				...READING_WITHOUT_REMINDER,
				reminder_lead_minutes: 1440,
			};
			serveActivities(api, [offWithLead]);
			await openLoadedActivity(offWithLead);

			expect(reminderSwitch(REMINDER_OFF_LABEL)).not.toBeChecked();
			expect(
				screen.queryByRole("switch", { name: "Lembrete 1 dia antes" }),
			).toBeNull();
		});

		it("shows the reminder off as Ativar lembrete, not checked", async () => {
			serveActivities(api, [READING_WITHOUT_REMINDER]);
			await openLoadedActivity(READING_WITHOUT_REMINDER);

			expect(reminderSwitch(REMINDER_OFF_LABEL)).not.toBeChecked();
			expect(
				screen.queryByRole("switch", { name: REMINDER_ON_LABEL }),
			).toBeNull();
		});

		it("turns the reminder off through the API and says it was turned off", async () => {
			acceptPatch(READING, { reminder_enabled: false });
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(
				await screen.findByRole("header", { name: REMINDER_DISABLED_TITLE }),
			).toBeOnTheScreen();
			expect(screen.queryByText(REMINDER_MESSAGE)).toBeNull();
			expect(patchRequests(READING).map(({ body }) => body)).toEqual([
				{ reminder_enabled: false },
			]);
			expect(reminderSwitch(REMINDER_OFF_LABEL)).not.toBeChecked();
		});

		it("turns the reminder on through the API and shows the notice of the design", async () => {
			serveActivities(api, [READING_WITHOUT_REMINDER]);
			acceptPatch(READING_WITHOUT_REMINDER, { reminder_enabled: true });
			await openLoadedActivity(READING_WITHOUT_REMINDER);

			await fireEvent.press(reminderSwitch(REMINDER_OFF_LABEL));

			expect(
				await screen.findByRole("header", { name: REMINDER_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByText(REMINDER_MESSAGE)).toBeOnTheScreen();
			expect(patchRequests(READING).map(({ body }) => body)).toEqual([
				{ reminder_enabled: true },
			]);
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
		});

		it("shows progress on the reminder and holds the other actions while sending", async () => {
			const patchGate = holdReminderPatch();
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			await waitFor(() => expect(reminderSwitch(REMINDER_ON_LABEL)).toBeBusy());
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeDisabled();
			expect(button("Excluir")).toBeDisabled();
			expect(statusOption(DONE_OPTION)).toBeDisabled();
			expect(statusOption(DONE_OPTION)).not.toBeBusy();
			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));
			expect(patchRequests(READING)).toHaveLength(1);

			await act(async () =>
				patchGate.resolve({
					status: 200,
					body: { ...READING, reminder_enabled: false },
				}),
			);

			await waitFor(() =>
				expect(reminderSwitch(REMINDER_OFF_LABEL)).not.toBeBusy(),
			);
			expect(reminderSwitch(REMINDER_OFF_LABEL)).toBeEnabled();
		});

		it("keeps the reminder as it was and says why when the API refuses", async () => {
			rejectReminderPatch(
				errorResponse(500, "INTERNAL_ERROR", UPDATE_FAILED_MESSAGE),
			);
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				UPDATE_FAILED_MESSAGE,
			);
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeEnabled();
			expect(
				screen.queryByRole("header", { name: REMINDER_DISABLED_TITLE }),
			).toBeNull();
		});

		it("shows the VALIDATION message of the backend, which has no field on this screen", async () => {
			rejectReminderPatch(
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					reminder_enabled: ["A atividade não tem horário para o lembrete."],
				}),
			);
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Dados inválidos.",
			);
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
		});

		it("says the activity was not found when it no longer exists", async () => {
			rejectReminderPatch(errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE));
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				NOT_FOUND_MESSAGE,
			);
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
		});

		it("says there is no connection when the network fails, keeping the reminder", async () => {
			api.failNetwork("PATCH", activityPath(READING.id));
			await openLoadedActivity(READING);

			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				NETWORK_MESSAGE,
			);
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeChecked();
		});

		it("closes the notice on Entendi", async () => {
			acceptPatch(READING, { reminder_enabled: false });
			await openLoadedActivity(READING);
			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));
			await screen.findByRole("header", { name: REMINDER_DISABLED_TITLE });

			await fireEvent.press(button("Entendi"));

			expect(
				screen.queryByRole("header", { name: REMINDER_DISABLED_TITLE }),
			).toBeNull();
		});

		it("closes the notice on the Android back button", async () => {
			acceptPatch(READING, { reminder_enabled: false });
			await openLoadedActivity(READING);
			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));
			await screen.findByRole("header", { name: REMINDER_DISABLED_TITLE });

			await fireEvent(modalAround(button("Entendi")), "requestClose");

			expect(
				screen.queryByRole("header", { name: REMINDER_DISABLED_TITLE }),
			).toBeNull();
		});
	});

	describe("error", () => {
		it("says the activity was not found and loads it when the retry works", async () => {
			api.on("GET", activityPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE),
			);
			await openActivity({ id: UNKNOWN_ID });
			expect(await screen.findByRole("alert")).toHaveTextContent(
				NOT_FOUND_MESSAGE,
			);
			api.on("GET", activityPath(UNKNOWN_ID), () => ({
				status: 200,
				body: { ...PARENTS_MEETING, id: UNKNOWN_ID },
			}));

			await fireEvent.press(button("Tentar novamente"));

			expect(
				await screen.findByRole("header", { name: PARENTS_MEETING.title }),
			).toBeOnTheScreen();
		});

		it("asks for the activity by id when it is not in the cached list", async () => {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [EXERCISES]);
			await openLoadedActivity(READING);

			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(1);
		});

		it("shows the error when the linked lesson cannot be loaded", async () => {
			api.on("GET", lessonPath(HISTORY.id), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às aulas."),
			);
			await openActivity(READING);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às aulas.",
			);
			expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openActivity(READING);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(0);
		});

		it("opens the activity from the cached list with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
			queryClient.setQueryData(queryKeys.lesson(HISTORY.id), HISTORY);
			onlineManager.setOnline(false);
			await openLoadedActivity(READING);

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(api.requestsTo("GET", activitiesPagePath())).toHaveLength(0);
		});
	});

	describe("actions without connection", () => {
		function cacheActivityAndLessons() {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
			queryClient.setQueryData(queryKeys.lesson(HISTORY.id), HISTORY);
		}

		it("disables the status, Excluir and Lembrete, without sending anything", async () => {
			cacheActivityAndLessons();
			onlineManager.setOnline(false);
			await openLoadedActivity(READING);

			await fireEvent.press(statusOption(DONE_OPTION));
			await fireEvent.press(button("Excluir"));
			await fireEvent.press(reminderSwitch(REMINDER_ON_LABEL));

			expect(statusOption(DONE_OPTION)).toBeDisabled();
			expect(statusOption(NOT_DONE_OPTION)).toBeDisabled();
			expect(button("Excluir")).toBeDisabled();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeDisabled();
			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(screen.queryByRole("header", { name: REMINDER_TITLE })).toBeNull();
			expect(patchRequests(READING)).toHaveLength(0);
			expect(deleteRequests(READING)).toHaveLength(0);
		});

		it("still opens the edition from Editar", async () => {
			cacheActivityAndLessons();
			onlineManager.setOnline(false);
			const { router } = await openLoadedActivity(READING);

			expect(button("Editar")).toBeEnabled();
			await fireEvent.press(button("Editar"));

			expect(router.getPathname()).toBe(`${activityUrl(READING)}/edit`);
		});

		it("disables the confirmation when the connection drops with it open", async () => {
			await openLoadedActivity(READING);
			await askToDelete();

			await act(async () => onlineManager.setOnline(false));
			await fireEvent.press(confirmDeleteButton());

			expect(confirmDeleteButton()).toBeDisabled();
			expect(button("Cancelar")).toBeEnabled();
			expect(deleteRequests(READING)).toHaveLength(0);
		});

		it("enables the actions again when the connection is back", async () => {
			cacheActivityAndLessons();
			onlineManager.setOnline(false);
			await openLoadedActivity(READING);

			await act(async () => onlineManager.setOnline(true));

			expect(statusOption(DONE_OPTION)).toBeEnabled();
			expect(button("Excluir")).toBeEnabled();
			expect(reminderSwitch(REMINDER_ON_LABEL)).toBeEnabled();
		});
	});

	describe("navigation", () => {
		it("opens the edition of the activity from Editar", async () => {
			const { router } = await openLoadedActivity(READING);

			await fireEvent.press(button("Editar"));

			expect(router.getPathname()).toBe(`${activityUrl(READING)}/edit`);
			expect(
				await screen.findByRole("button", { name: "Salvar" }),
			).toBeOnTheScreen();
		});

		it("goes back to Minhas Atividades, where the activity was opened", async () => {
			const { router } = await openFromList(READING);

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe(ACTIVITIES_URL);
		});

		it("goes back to Planos de Aula when the activity was opened straight from a link", async () => {
			const { router } = await openLoadedActivity(READING);

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});
	});
});
