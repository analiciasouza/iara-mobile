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
import { lessonOptionsWindow } from "@/lib/lesson-options";
import { queryClient } from "@/lib/query-client";
import {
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
	instantAt,
	LESSONS_PATH,
	lessonPath,
	localDay,
	PHILOSOPHY,
	requestedLessonWindows,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import { pickInNativePicker } from "@/test-support/native-picker";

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
const HEADER_TITLE = "Atividades";
const TITLE_LABEL = "Título da atividade, obrigatório";
const LESSON_LABEL = "Vincular a uma aula, opcional";
const DATE_LABEL = "Data da atividade";
const TIME_LABEL = "Horário da atividade";
const DESCRIPTION_LABEL = "Descrição, obrigatório";
const SUBMIT_LABEL = "Salvar";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";
const NOT_FOUND_MESSAGE = "Atividade não encontrada.";
const UNKNOWN_ID = "aa000000-0000-4000-8000-00000000ffff";
const HISTORY_OPTION = "História – 2º Médio A • Sala 3, 14/09/2026, 10:00";
const PHILOSOPHY_OPTION = "Filosofia – 3º Médio B • Sala 14, 14/09/2026, 07:30";
// As atividades dos testes são de hoje: as opções de aula ficam em torno de hoje.
const AROUND_TODAY = lessonOptionsWindow(localDay());
// Leitura marcada para longe de hoje, ainda vinculada à aula de História de hoje.
const FAR_DAY = 100;
const FAR_READING: Activity = {
	...READING,
	id: "aa000000-0000-4000-8000-0000000000c1",
	starts_at: instantAt(FAR_DAY, 10, 0),
};

function activityUrl(activity: Pick<Activity, "id">) {
	return `/lesson-plans/activities/${activity.id}`;
}

function editUrl(activity: Pick<Activity, "id">) {
	return `${activityUrl(activity)}/edit`;
}

async function openEdit(activity: Pick<Activity, "id">) {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: editUrl(activity),
	});
	await screen.findByRole("header", { name: HEADER_TITLE });
	return { router };
}

async function openLoadedEdit(activity: Pick<Activity, "id">) {
	const opened = await openEdit(activity);
	await screen.findByRole("button", { name: SUBMIT_LABEL });
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function hiddenButton(name: string) {
	return screen.getByRole("button", { name, includeHiddenElements: true });
}

describe("edit activity screen", () => {
	let api: FakeApi;

	function patchRequests(activity: Activity) {
		return api.requestsTo("PATCH", activityPath(activity.id));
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

	describe("form", () => {
		it("reuses the registration form, filled with the activity", async () => {
			await openLoadedEdit(READING);

			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue(
				READING.title,
			);
			expect(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			).toHaveAccessibilityValue({ text: HISTORY_OPTION });
			expect(screen.getByRole("radio", { name: "Com aula" })).toBeChecked();
			expect(hiddenButton(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
			expect(hiddenButton(TIME_LABEL)).toHaveAccessibilityValue({
				text: "10:00",
			});
			expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveDisplayValue(
				READING.description,
			);
		});

		it("offers the lessons from 30 days before to 60 days after the day of the activity", async () => {
			serveActivities(api, [FAR_READING]);
			serveLessons(api, [PHILOSOPHY, HISTORY]);
			await openLoadedEdit(FAR_READING);

			expect(requestedLessonWindows(api)).toEqual([
				lessonOptionsWindow(localDay(FAR_DAY)),
			]);
		});

		it("keeps the linked lesson marked when it is out of the window, fetching it by id", async () => {
			serveActivities(api, [FAR_READING]);
			await openLoadedEdit(FAR_READING);

			expect(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			).toHaveAccessibilityValue({ text: HISTORY_OPTION });
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(1);
		});

		it("does not fetch the linked lesson by id when the window already has it", async () => {
			await openLoadedEdit(READING);

			expect(requestedLessonWindows(api)).toEqual([AROUND_TODAY]);
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(0);
		});

		it("asks for no lesson before the activity arrives", async () => {
			const activityGate = deferred<FakeApiResponse>();
			api.on("GET", activityPath(READING.id), () => activityGate.promise);
			await openEdit(READING);
			await screen.findByRole("progressbar", { name: "Carregando atividade" });

			expect(requestedLessonWindows(api)).toEqual([]);

			await act(async () =>
				activityGate.resolve({ status: 200, body: READING }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });
			expect(requestedLessonWindows(api)).toEqual([AROUND_TODAY]);
		});

		it("follows a new date with the lessons around it", async () => {
			await openLoadedEdit(READING);

			await fireEvent.press(hiddenButton(DATE_LABEL));
			await pickInNativePicker(localDay(FAR_DAY));

			await waitFor(() =>
				expect(requestedLessonWindows(api)).toEqual([
					AROUND_TODAY,
					lessonOptionsWindow(localDay(FAR_DAY)),
				]),
			);
			// A aula vinculada saiu da janela e continua marcada.
			await waitFor(() =>
				expect(
					screen.getByRole("combobox", { name: LESSON_LABEL }),
				).toHaveAccessibilityValue({ text: HISTORY_OPTION }),
			);
		});

		it("opens a standalone activity as Avulsa", async () => {
			await openLoadedEdit(PARENTS_MEETING);

			expect(screen.getByRole("radio", { name: "Avulsa" })).toBeChecked();
		});

		it("announces the loading until the activity arrives", async () => {
			const activityGate = deferred<FakeApiResponse>();
			api.on("GET", activityPath(READING.id), () => activityGate.promise);
			await openEdit(READING);

			expect(
				await screen.findByRole("progressbar", {
					name: "Carregando atividade",
				}),
			).toBeOnTheScreen();

			await act(async () =>
				activityGate.resolve({ status: 200, body: READING }),
			);

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});
	});

	describe("save", () => {
		it("patches every field of the form and goes back to the detail, already updated", async () => {
			acceptPatch(READING, { title: "Leitura Cap. 5", lesson: PHILOSOPHY.id });
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: activityUrl(READING),
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Editar" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });
			await fireEvent.changeText(
				screen.getByLabelText(TITLE_LABEL),
				"Leitura Cap. 5",
			);
			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);
			await fireEvent.press(
				await screen.findByRole("radio", { name: PHILOSOPHY_OPTION }),
			);

			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(activityUrl(READING)),
			);
			expect(patchRequests(READING)[0].body).toEqual({
				title: "Leitura Cap. 5",
				description: READING.description,
				starts_at: READING.starts_at,
				lesson_id: PHILOSOPHY.id,
				reminder_lead_minutes: READING.reminder_lead_minutes,
			});
			expect(
				await screen.findByRole("header", { name: "Leitura Cap. 5" }),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Filosofia – 3º Médio B • Sala 14"),
			).toBeOnTheScreen();
		});

		it("patches the chosen reminder lead", async () => {
			acceptPatch(READING, { reminder_lead_minutes: 1440 });
			await openLoadedEdit(READING);
			const leadField = screen.getByRole("combobox", { name: "Lembrar" });

			expect(leadField).toHaveAccessibilityValue({ text: "30 minutos antes" });
			await fireEvent.press(leadField);
			await fireEvent.press(
				await screen.findByRole("radio", { name: "1 dia antes" }),
			);
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(patchRequests(READING)).toHaveLength(1));
			expect(patchRequests(READING)[0].body).toMatchObject({
				reminder_lead_minutes: 1440,
			});
		});

		it("keeps the saved lead, disabled, when the reminder is off", async () => {
			const readingWithoutReminder: Activity = {
				...READING,
				reminder_enabled: false,
				reminder_lead_minutes: 10080,
			};
			serveActivities(api, [readingWithoutReminder]);
			acceptPatch(readingWithoutReminder, {});
			await openLoadedEdit(readingWithoutReminder);
			const leadField = screen.getByRole("combobox", {
				name: "Lembrar",
				disabled: true,
			});

			expect(leadField).toHaveAccessibilityValue({ text: "7 dias antes" });
			expect(screen.getByText("Lembrete desativado")).toBeOnTheScreen();
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(patchRequests(readingWithoutReminder)).toHaveLength(1),
			);
			expect(patchRequests(readingWithoutReminder)[0].body).toMatchObject({
				reminder_lead_minutes: 10080,
			});
		});

		it("unlinks the lesson with Avulsa", async () => {
			acceptPatch(READING, { lesson: null });
			await openLoadedEdit(READING);

			await fireEvent.press(screen.getByRole("radio", { name: "Avulsa" }));
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(patchRequests(READING)).toHaveLength(1));
			expect(patchRequests(READING)[0].body).toMatchObject({ lesson_id: null });
		});

		it("moves the activity to the new day and time", async () => {
			acceptPatch(EXERCISES, {});
			await openLoadedEdit(EXERCISES);
			await fireEvent.press(hiddenButton(DATE_LABEL));
			await pickInNativePicker(new Date(2026, 8, 21, 18, 0));
			await fireEvent.press(hiddenButton(TIME_LABEL));
			await pickInNativePicker(new Date(2026, 0, 1, 8, 15));

			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(patchRequests(EXERCISES)).toHaveLength(1));
			expect(patchRequests(EXERCISES)[0].body).toMatchObject({
				starts_at: new Date(2026, 8, 21, 8, 15).toISOString(),
			});
		});

		it("goes to the detail when the edition was opened straight from a link", async () => {
			acceptPatch(READING, {});
			const { router } = await openLoadedEdit(READING);

			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(activityUrl(READING)),
			);
		});

		it("shows progress on the button and does not send twice", async () => {
			const patchGate = deferred<FakeApiResponse>();
			api.on("PATCH", activityPath(READING.id), () => patchGate.promise);
			const { router } = await openLoadedEdit(READING);

			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(button(SUBMIT_LABEL)).toBeBusy());
			await fireEvent.press(button(SUBMIT_LABEL));
			expect(patchRequests(READING)).toHaveLength(1);

			await act(async () => patchGate.resolve({ status: 200, body: READING }));

			await waitFor(() =>
				expect(router.getPathname()).toBe(activityUrl(READING)),
			);
		});
	});

	describe("API errors", () => {
		it("puts the VALIDATION details on the fields and stays on the form", async () => {
			api.on("PATCH", activityPath(READING.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					title: ["Já existe uma atividade com este título."],
					lesson_id: ["Aula não encontrada."],
					reminder_lead_minutes: ["Escolha uma antecedência válida."],
				}),
			);
			const { router } = await openLoadedEdit(READING);

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText("Já existe uma atividade com este título."),
			).toBeOnTheScreen();
			expect(screen.getByRole("combobox", { name: LESSON_LABEL })).toHaveProp(
				"accessibilityHint",
				"Aula não encontrada.",
			);
			expect(screen.getByRole("combobox", { name: "Lembrar" })).toHaveProp(
				"accessibilityHint",
				"Escolha uma antecedência válida.",
			);
			expect(router.getPathname()).toBe(editUrl(READING));
		});

		it("says there is no connection and keeps what was typed", async () => {
			api.failNetwork("PATCH", activityPath(READING.id));
			const { router } = await openLoadedEdit(READING);
			await fireEvent.changeText(
				screen.getByLabelText(DESCRIPTION_LABEL),
				"Nova descrição",
			);

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe(editUrl(READING));
			expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveDisplayValue(
				"Nova descrição",
			);
		});
	});

	describe("error", () => {
		it("says the activity was not found", async () => {
			api.on("GET", activityPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", NOT_FOUND_MESSAGE),
			);
			await openEdit({ id: UNKNOWN_ID });

			expect(await screen.findByRole("alert")).toHaveTextContent(
				NOT_FOUND_MESSAGE,
			);
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();
		});

		it("shows the error when the lessons cannot be loaded", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às aulas."),
			);
			await openEdit(READING);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às aulas.",
			);
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached", async () => {
			onlineManager.setOnline(false);
			await openEdit(READING);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
		});

		it("opens the form from the cached list with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
			queryClient.setQueryData(queryKeys.lessonsInWindow(AROUND_TODAY), [
				HISTORY,
			]);
			onlineManager.setOnline(false);
			await openLoadedEdit(READING);

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(0);
		});
	});

	describe("offline submit", () => {
		function cacheActivityAndLessons() {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
			queryClient.setQueryData(queryKeys.lessonsInWindow(AROUND_TODAY), [
				HISTORY,
			]);
		}

		it("disables Salvar without connection, keeping the fields editable and what was typed", async () => {
			cacheActivityAndLessons();
			onlineManager.setOnline(false);
			await openLoadedEdit(READING);

			await fireEvent.changeText(
				screen.getByLabelText(TITLE_LABEL),
				"Leitura em grupo",
			);
			await fireEvent.press(button(SUBMIT_LABEL));

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(patchRequests(READING)).toHaveLength(0);
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue(
				"Leitura em grupo",
			);
		});

		it("saves what was typed offline once the connection is back", async () => {
			cacheActivityAndLessons();
			onlineManager.setOnline(false);
			const { router } = await openLoadedEdit(READING);
			await fireEvent.changeText(
				screen.getByLabelText(TITLE_LABEL),
				"Leitura em grupo",
			);
			acceptPatch(READING, { title: "Leitura em grupo" });

			await act(async () => onlineManager.setOnline(true));
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(patchRequests(READING)).toHaveLength(1));
			expect(patchRequests(READING)[0].body).toMatchObject({
				title: "Leitura em grupo",
			});
			await waitFor(() =>
				expect(router.getPathname()).toBe(activityUrl(READING)),
			);
		});
	});

	describe("navigation", () => {
		it("goes back to the detail from the back arrow, without saving", async () => {
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: activityUrl(READING),
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Editar" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe(activityUrl(READING));
			expect(patchRequests(READING)).toHaveLength(0);
		});

		it("keeps the Planos de Aula tab selected", async () => {
			await openLoadedEdit(READING);

			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Planos de Aula"]);
		});
	});
});
