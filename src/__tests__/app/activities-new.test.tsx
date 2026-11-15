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
import { localDayKey } from "@/lib/dates";
import { lessonOptionsWindow } from "@/lib/lesson-options";
import { queryClient } from "@/lib/query-client";
import {
	ACTIVITIES_PATH,
	activitiesPagePath,
	activityPath,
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
	lessonsPage,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	requestedLessonWindows,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import { pickInNativePicker } from "@/test-support/native-picker";

const APP_DIRECTORY = "./src/app";
const ACTIVITIES_URL = "/lesson-plans/activities";
const NEW_ACTIVITY_URL = "/lesson-plans/activities/new";
const CREATED_ACTIVITY_URL = `${ACTIVITIES_URL}/aa000000-0000-4000-8000-000000000009`;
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
const HISTORY_OPTION = "História – 2º Médio A • Sala 3, 14/09/2026, 10:00";

const TOMORROW = 1;
// O formulário abre sem data: as opções de aula ficam em torno de hoje.
const AROUND_TODAY = lessonOptionsWindow(localDay());
// Dia longe de hoje, com uma janela que não alcança as aulas de hoje.
const FAR_DAY = 200;
const FAR_LESSON = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-0000000000c1",
	subject: "Geografia",
	starts_at: instantAt(FAR_DAY, 8, 0),
	ends_at: instantAt(FAR_DAY, 8, 50),
};
const FAR_LESSON_OPTION = "Geografia – 3º Médio B • Sala 14, 02/04/2027, 08:00";
const CREATED_ACTIVITY: Activity = {
	...PARENTS_MEETING,
	id: "aa000000-0000-4000-8000-000000000009",
	lesson: null,
	title: "Correção de provas",
	description: "Corrigir as provas do bimestre.",
	starts_at: instantAt(TOMORROW, 15, 0),
};

async function openNewActivity() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: NEW_ACTIVITY_URL,
	});
	await screen.findByRole("header", { name: HEADER_TITLE });
	return { router };
}

async function openLoadedForm() {
	const opened = await openNewActivity();
	await screen.findByRole("button", { name: SUBMIT_LABEL });
	return opened;
}

function lessonOptionLabels() {
	return screen
		.queryAllByRole("radio", { name: /Médio/ })
		.map((lesson) => String(lesson.props.accessibilityLabel));
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

async function pick(label: string, localDate: Date) {
	await fireEvent.press(
		screen.getByRole("button", { name: label, includeHiddenElements: true }),
	);
	await pickInNativePicker(localDate);
}

async function fillActivity() {
	await fireEvent.changeText(
		screen.getByLabelText(TITLE_LABEL),
		CREATED_ACTIVITY.title,
	);
	await pick(DATE_LABEL, localDay(TOMORROW));
	await pick(TIME_LABEL, new Date(2026, 0, 1, 15, 0));
	await fireEvent.changeText(
		screen.getByLabelText(DESCRIPTION_LABEL),
		CREATED_ACTIVITY.description,
	);
}

async function sendActivity() {
	await fillActivity();
	await fireEvent.press(button(SUBMIT_LABEL));
}

describe("new activity screen", () => {
	let api: FakeApi;

	function postRequests() {
		return api.requestsTo("POST", ACTIVITIES_PATH);
	}

	// O backend de mentira cria a atividade, devolve a atividade inteira, com `id`, e passa a
	// devolvê-la na lista.
	function acceptPost() {
		api.on("POST", ACTIVITIES_PATH, () => {
			serveActivities(api, [READING, CREATED_ACTIVITY]);
			return { status: 201, body: CREATED_ACTIVITY };
		});
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveActivities(api, [READING]);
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
		it("keeps Atividades in the header and shows the fields of the design, empty", async () => {
			await openLoadedForm();

			expect(
				screen.getByRole("header", { name: HEADER_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue("");
			expect(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			).toHaveAccessibilityValue({ text: "Selecione uma aula" });
			expect(screen.getByRole("radio", { name: "Avulsa" })).toBeChecked();
			expect(screen.getByText("Data e horário")).toBeOnTheScreen();
			expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveDisplayValue("");
		});

		it("offers the lessons from 30 days before to 60 days after today while no date is chosen", async () => {
			serveLessons(api, [PHILOSOPHY, HISTORY, FAR_LESSON]);
			await openLoadedForm();

			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);

			expect(
				(await screen.findAllByRole("radio", { name: /Médio/ })).map(
					(lesson) => lesson.props.accessibilityLabel,
				),
			).toEqual([
				"Filosofia – 3º Médio B • Sala 14, 14/09/2026, 07:30",
				HISTORY_OPTION,
			]);
			expect(requestedLessonWindows(api)).toEqual([AROUND_TODAY]);
		});

		it("follows the chosen date with the lessons around it, keeping what was typed", async () => {
			serveLessons(api, [PHILOSOPHY, HISTORY, FAR_LESSON]);
			await openLoadedForm();
			await fireEvent.changeText(
				screen.getByLabelText(TITLE_LABEL),
				CREATED_ACTIVITY.title,
			);

			await pick(DATE_LABEL, localDay(FAR_DAY));
			await waitFor(() =>
				expect(requestedLessonWindows(api)).toEqual([
					AROUND_TODAY,
					lessonOptionsWindow(localDay(FAR_DAY)),
				]),
			);
			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);

			await waitFor(() =>
				expect(lessonOptionLabels()).toEqual([FAR_LESSON_OPTION]),
			);
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue(
				CREATED_ACTIVITY.title,
			);
		});

		it("keeps the chosen lesson marked when the new date leaves it out of the window", async () => {
			serveLessons(api, [PHILOSOPHY, HISTORY, FAR_LESSON]);
			await openLoadedForm();
			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);
			await fireEvent.press(
				await screen.findByRole("radio", { name: HISTORY_OPTION }),
			);

			await pick(DATE_LABEL, localDay(FAR_DAY));
			await waitFor(() => expect(requestedLessonWindows(api)).toHaveLength(2));

			expect(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			).toHaveAccessibilityValue({ text: HISTORY_OPTION });
			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);
			await waitFor(() =>
				expect(lessonOptionLabels()).toEqual([
					HISTORY_OPTION,
					FAR_LESSON_OPTION,
				]),
			);
			// A aula escolhida veio da janela anterior, que ficou em cache.
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(0);
		});

		describe("opened on a day of the Agenda", () => {
			async function openOnDay(daysFromToday: number) {
				await renderRouter(APP_DIRECTORY, {
					initialUrl: `${NEW_ACTIVITY_URL}?date=${localDayKey(localDay(daysFromToday))}`,
				});
				await screen.findByRole("button", { name: SUBMIT_LABEL });
			}

			it("opens with the day of the route already chosen", async () => {
				await openOnDay(TOMORROW);

				expect(
					screen.getByRole("button", {
						name: DATE_LABEL,
						includeHiddenElements: true,
					}),
				).toHaveAccessibilityValue({ text: "15/09/2026" });
			});

			it("offers the lessons around that day, and not around today", async () => {
				serveLessons(api, [PHILOSOPHY, HISTORY, FAR_LESSON]);
				await openOnDay(FAR_DAY);

				await fireEvent.press(
					screen.getByRole("combobox", { name: LESSON_LABEL }),
				);

				await waitFor(() =>
					expect(lessonOptionLabels()).toEqual([FAR_LESSON_OPTION]),
				);
				expect(requestedLessonWindows(api)).toEqual([
					lessonOptionsWindow(localDay(FAR_DAY)),
				]);
			});

			it("posts the activity on that day", async () => {
				acceptPost();
				await openOnDay(TOMORROW);
				await fireEvent.changeText(
					screen.getByLabelText(TITLE_LABEL),
					CREATED_ACTIVITY.title,
				);
				await pick(TIME_LABEL, new Date(2026, 0, 1, 15, 0));
				await fireEvent.changeText(
					screen.getByLabelText(DESCRIPTION_LABEL),
					CREATED_ACTIVITY.description,
				);

				await fireEvent.press(button(SUBMIT_LABEL));

				await waitFor(() => expect(postRequests()).toHaveLength(1));
				expect(postRequests()[0].body).toMatchObject({
					starts_at: CREATED_ACTIVITY.starts_at,
				});
			});
		});

		it("keeps the Planos de Aula tab selected", async () => {
			await openLoadedForm();

			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Planos de Aula"]);
		});
	});

	describe("lessons of the list", () => {
		it("announces the loading until the lessons arrive", async () => {
			const lessonsGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(AROUND_TODAY), () => lessonsGate.promise);
			await openNewActivity();

			expect(
				await screen.findByRole("progressbar", { name: "Carregando aulas" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();

			await act(async () =>
				lessonsGate.resolve({ status: 200, body: lessonsPage([]) }),
			);

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});

		it("shows the backend message and the form when the retry works", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às aulas."),
			);
			await openNewActivity();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às aulas.",
			);
			serveLessons(api, [HISTORY]);

			await fireEvent.press(button("Tentar novamente"));

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});
	});

	describe("validation", () => {
		it("asks for the required fields, the description included, without calling the API", async () => {
			await openLoadedForm();

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText("Informe o título da atividade"),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Informe a descrição da atividade"),
			).toBeOnTheScreen();
			expect(postRequests()).toHaveLength(0);
		});
	});

	describe("create", () => {
		it("posts the activity in UTC, without a lesson", async () => {
			acceptPost();
			await openLoadedForm();

			await sendActivity();

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toEqual({
				title: CREATED_ACTIVITY.title,
				description: CREATED_ACTIVITY.description,
				starts_at: CREATED_ACTIVITY.starts_at,
				lesson_id: null,
				reminder_lead_minutes: 30,
			});
		});

		it("sends the chosen reminder lead", async () => {
			acceptPost();
			await openLoadedForm();
			await fireEvent.press(screen.getByRole("combobox", { name: "Lembrar" }));
			await fireEvent.press(
				await screen.findByRole("radio", { name: "3 dias antes" }),
			);

			await sendActivity();

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toMatchObject({
				reminder_lead_minutes: 4320,
			});
		});

		it("sends the chosen lesson", async () => {
			acceptPost();
			await openLoadedForm();
			await fireEvent.press(
				screen.getByRole("combobox", { name: LESSON_LABEL }),
			);
			await fireEvent.press(
				await screen.findByRole("radio", { name: HISTORY_OPTION }),
			);

			await sendActivity();

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toMatchObject({ lesson_id: HISTORY.id });
		});

		it("goes back from the created activity to Minhas Atividades, with the new activity on it", async () => {
			acceptPost();
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: ACTIVITIES_URL,
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Nova atividade" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await sendActivity();
			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_ACTIVITY_URL),
			);

			// O formulário saiu da pilha: voltar da atividade criada leva direto à lista.
			await fireEvent.press(
				await screen.findByRole("button", { name: "Voltar" }),
			);

			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));
			expect(
				await screen.findByRole("link", {
					name: "Correção de provas, Avulsa, Amanhã, 15:00, Não concluída",
				}),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", activitiesPagePath())).toHaveLength(2);
		});

		it("opens the created activity, from the answer of the API, without asking for it again", async () => {
			acceptPost();
			const { router } = await openLoadedForm();

			await sendActivity();

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_ACTIVITY_URL),
			);
			expect(
				await screen.findByRole("header", { name: CREATED_ACTIVITY.title }),
			).toBeOnTheScreen();
			expect(screen.getByText(CREATED_ACTIVITY.description)).toBeOnTheScreen();
			expect(
				api.requestsTo("GET", activityPath(CREATED_ACTIVITY.id)),
			).toHaveLength(0);
		});

		it("shows progress on the button and does not send twice", async () => {
			const postGate = deferred<FakeApiResponse>();
			api.on("POST", ACTIVITIES_PATH, () => postGate.promise);
			const { router } = await openLoadedForm();

			await sendActivity();

			await waitFor(() => expect(button(SUBMIT_LABEL)).toBeBusy());
			await fireEvent.press(button(SUBMIT_LABEL));
			expect(postRequests()).toHaveLength(1);
			expect(router.getPathname()).toBe(NEW_ACTIVITY_URL);

			await act(async () =>
				postGate.resolve({ status: 201, body: CREATED_ACTIVITY }),
			);

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_ACTIVITY_URL),
			);
		});
	});

	describe("API errors", () => {
		it("puts the VALIDATION details on the fields and stays on the form", async () => {
			api.on("POST", ACTIVITIES_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					starts_at: ["Escolha um horário futuro."],
					description: ["Descreva a atividade."],
					reminder_lead_minutes: ["Escolha uma antecedência válida."],
				}),
			);
			const { router } = await openLoadedForm();

			await sendActivity();

			expect(
				await screen.findByText("Descreva a atividade."),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("button", {
					name: DATE_LABEL,
					includeHiddenElements: true,
				}),
			).toHaveProp("accessibilityHint", "Escolha um horário futuro.");
			expect(screen.getByRole("combobox", { name: "Lembrar" })).toHaveProp(
				"accessibilityHint",
				"Escolha uma antecedência válida.",
			);
			expect(router.getPathname()).toBe(NEW_ACTIVITY_URL);
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue(
				CREATED_ACTIVITY.title,
			);
		});

		it("says there is no connection, keeps what was typed and lets it be sent again", async () => {
			api.failNetwork("POST", ACTIVITIES_PATH);
			const { router } = await openLoadedForm();

			await sendActivity();

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe(NEW_ACTIVITY_URL);
			expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveDisplayValue(
				CREATED_ACTIVITY.description,
			);

			acceptPost();
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_ACTIVITY_URL),
			);
			expect(postRequests()).toHaveLength(2);
		});

		it("never shows the error code or the status", async () => {
			api.on("POST", ACTIVITIES_PATH, () => ({ status: 500, body: "boom" }));
			await openLoadedForm();

			await sendActivity();

			const alert = await screen.findByRole("alert");
			expect(alert).not.toHaveTextContent(/500|UNEXPECTED_RESPONSE|INTERNAL/);
		});
	});

	describe("offline", () => {
		it("opens the form with the cached lessons and the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(AROUND_TODAY), [
				HISTORY,
			]);
			onlineManager.setOnline(false);
			await openLoadedForm();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(requestedLessonWindows(api)).toEqual([]);
		});
	});

	describe("offline submit", () => {
		it("disables Salvar without connection, keeping the fields editable and what was typed", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(AROUND_TODAY), [
				HISTORY,
			]);
			onlineManager.setOnline(false);
			const { router } = await openLoadedForm();

			await sendActivity();

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(postRequests()).toHaveLength(0);
			expect(router.getPathname()).toBe(NEW_ACTIVITY_URL);
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveDisplayValue(
				CREATED_ACTIVITY.title,
			);
			expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveDisplayValue(
				CREATED_ACTIVITY.description,
			);
		});

		it("sends what was typed offline once the connection is back", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(AROUND_TODAY), [
				HISTORY,
			]);
			onlineManager.setOnline(false);
			const { router } = await openLoadedForm();
			await fillActivity();
			acceptPost();

			await act(async () => onlineManager.setOnline(true));
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_ACTIVITY_URL),
			);
			expect(postRequests()).toHaveLength(1);
		});
	});

	describe("navigation", () => {
		it("goes back to Minhas Atividades from the back arrow, without creating anything", async () => {
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: ACTIVITIES_URL,
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Nova atividade" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe(ACTIVITIES_URL);
			expect(postRequests()).toHaveLength(0);
		});
	});
});
