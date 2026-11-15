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
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { localDayKey } from "@/lib/dates";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	dayWindow,
	freezeDateAt,
	instantAt,
	LESSONS_PATH,
	lessonPath,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	lessonPlanPath,
	lessonPlansPagePath,
	serveLessonPlans,
} from "@/test-support/lesson-plan-fixtures";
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
const NEW_LESSON_URL = "/lesson-plans/lessons/new";
const LESSONS_URL = "/lesson-plans/lessons";
const CREATED_LESSON_URL = `${LESSONS_URL}/ee000000-0000-4000-8000-000000000009`;
const HEADER_TITLE = "Minhas Aulas";
const CONTENT_TITLE = "Nova aula";
const SUBJECT_LABEL = "Nome da disciplina";
const CLASS_LABEL = "Turma";
const DATE_LABEL = "Data da aula";
const START_LABEL = "Hora de Início";
const END_LABEL = "Hora de Término";
const PLAN_LABEL = "Plano de aula";
const SUBMIT_LABEL = "Criar aula";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";

const TOMORROW = 1;
const CREATED_LESSON: Lesson = {
	...SOCIOLOGY,
	id: "ee000000-0000-4000-8000-000000000009",
	lesson_plan: null,
	// Sem `title` no envio, a API dá à aula o nome da disciplina. O formulário não tem sala.
	title: "Geografia",
	subject: "Geografia",
	class_group: "1º Médio A",
	location: "",
	starts_at: instantAt(TOMORROW, 10, 0),
	ends_at: instantAt(TOMORROW, 10, 50),
};

// O dia de amanhã no endereço, como o "+" da tela do dia o monta.
function tomorrowKey() {
	return localDayKey(localDay(TOMORROW));
}

async function openNewLesson() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: NEW_LESSON_URL,
	});
	await screen.findByRole("header", { name: CONTENT_TITLE });
	return { router };
}

async function openLoadedForm() {
	const opened = await openNewLesson();
	await screen.findByRole("button", { name: SUBMIT_LABEL });
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function hiddenButton(name: string) {
	return screen.getByRole("button", { name, includeHiddenElements: true });
}

async function pick(label: string, localDate: Date) {
	await fireEvent.press(hiddenButton(label));
	await pickInNativePicker(localDate);
}

async function fillLesson() {
	await fireEvent.changeText(
		screen.getByLabelText(SUBJECT_LABEL),
		CREATED_LESSON.subject,
	);
	await fireEvent.changeText(
		screen.getByLabelText(CLASS_LABEL),
		CREATED_LESSON.class_group,
	);
	await pick(DATE_LABEL, localDay(TOMORROW));
	await pick(START_LABEL, new Date(2026, 0, 1, 10, 0));
	await pick(END_LABEL, new Date(2026, 0, 1, 10, 50));
}

async function sendLesson() {
	await fillLesson();
	await fireEvent.press(button(SUBMIT_LABEL));
}

describe("new lesson screen", () => {
	let api: FakeApi;

	function postRequests() {
		return api.requestsTo("POST", LESSONS_PATH);
	}

	// O backend de mentira cria a aula, devolve a aula inteira, com `id`, e passa a devolvê-la
	// na lista.
	function acceptPost() {
		api.on("POST", LESSONS_PATH, () => {
			serveLessons(api, [PHILOSOPHY, SOCIOLOGY, CREATED_LESSON]);
			return { status: 201, body: CREATED_LESSON };
		});
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveLessons(api, [PHILOSOPHY, SOCIOLOGY]);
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
	});

	describe("form", () => {
		it("keeps Minhas Aulas in the header and names itself in the content, as in the design", async () => {
			await openLoadedForm();

			expect(
				screen.getByRole("header", { name: HEADER_TITLE }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: CONTENT_TITLE }),
			).toBeOnTheScreen();
		});

		it("shows the blocks and fields of the design, empty", async () => {
			await openLoadedForm();

			expect(
				screen.getByRole("header", {
					name: "Informações Básicas, obrigatório",
				}),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Vincular Plano de aula" }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue("");
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue("");
			expect(button(DATE_LABEL)).toBeOnTheScreen();
			expect(button(START_LABEL)).toBeOnTheScreen();
			expect(button(END_LABEL)).toBeOnTheScreen();
			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: "Selecionar" });
		});

		it("offers every lesson plan of the list, without calling the detail of any", async () => {
			await openLoadedForm();

			await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));

			expect(
				(await screen.findAllByRole("radio")).map(
					(plan) => plan.props.accessibilityLabel,
				),
			).toEqual([COLD_WAR.title, ETHICS.title]);
			expect(api.requestsTo("GET", lessonPlanPath(COLD_WAR.id))).toHaveLength(
				0,
			);
		});

		it("opens with the day of the route already chosen, as from a day of the Agenda", async () => {
			await renderRouter(APP_DIRECTORY, {
				initialUrl: `${NEW_LESSON_URL}?date=2026-11-18`,
			});
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			expect(button(DATE_LABEL)).toHaveAccessibilityValue({
				text: "18/11/2026",
			});
		});

		it("posts the lesson on the day of the route", async () => {
			acceptPost();
			await renderRouter(APP_DIRECTORY, {
				initialUrl: `${NEW_LESSON_URL}?date=${tomorrowKey()}`,
			});
			await screen.findByRole("button", { name: SUBMIT_LABEL });
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				CREATED_LESSON.subject,
			);
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				CREATED_LESSON.class_group,
			);
			await pick(START_LABEL, new Date(2026, 0, 1, 10, 0));
			await pick(END_LABEL, new Date(2026, 0, 1, 10, 50));

			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toMatchObject({
				starts_at: CREATED_LESSON.starts_at,
				ends_at: CREATED_LESSON.ends_at,
			});
		});

		it("opens without a date when the date of the route is not a day", async () => {
			await renderRouter(APP_DIRECTORY, {
				initialUrl: `${NEW_LESSON_URL}?date=amanha`,
			});
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			expect(button(DATE_LABEL)).toHaveAccessibilityValue({
				text: "dd/mm/aaaa",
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

	describe("lesson plans of the list", () => {
		it("announces the loading under the title until the plans arrive", async () => {
			const plansGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(), () => plansGate.promise);
			await openNewLesson();

			expect(
				await screen.findByRole("progressbar", {
					name: "Carregando planos de aula",
				}),
			).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();

			await act(async () =>
				plansGate.resolve({
					status: 200,
					body: { count: 0, next: null, previous: null, results: [] },
				}),
			);

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});

		it("shows the backend message and the form when the retry works", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openNewLesson();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso aos planos.",
			);
			serveLessonPlans(api, [COLD_WAR]);

			await fireEvent.press(button("Tentar novamente"));

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});
	});

	describe("validation", () => {
		it("asks for the required fields without calling the API", async () => {
			await openLoadedForm();

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText("Informe o nome da disciplina"),
			).toBeOnTheScreen();
			expect(screen.getByText("Informe a data da aula")).toBeOnTheScreen();
			expect(postRequests()).toHaveLength(0);
		});

		it("refuses an end time before the start time without calling the API", async () => {
			await openLoadedForm();
			await fillLesson();
			await pick(END_LABEL, new Date(2026, 0, 1, 9, 0));

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText(
					"A hora de término deve ser depois da hora de início",
				),
			).toBeOnTheScreen();
			expect(postRequests()).toHaveLength(0);
		});
	});

	describe("create", () => {
		it("posts the lesson in UTC, with the class in class_group, without title and room", async () => {
			acceptPost();
			await openLoadedForm();

			await sendLesson();

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toEqual({
				subject: "Geografia",
				class_group: "1º Médio A",
				starts_at: CREATED_LESSON.starts_at,
				ends_at: CREATED_LESSON.ends_at,
				lesson_plan_id: null,
			});
		});

		it("sends the chosen lesson plan", async () => {
			acceptPost();
			await openLoadedForm();
			await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));
			await fireEvent.press(
				await screen.findByRole("radio", { name: ETHICS.title }),
			);

			await sendLesson();

			await waitFor(() => expect(postRequests()).toHaveLength(1));
			expect(postRequests()[0].body).toMatchObject({
				lesson_plan_id: ETHICS.id,
			});
		});

		it("opens the data of the created lesson, from the answer of the API, without asking for it again", async () => {
			acceptPost();
			const { router } = await openLoadedForm();

			await sendLesson();

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_LESSON_URL),
			);
			expect(
				await screen.findByRole("header", { name: "Dados da Aula" }),
			).toBeOnTheScreen();
			expect(
				screen.getByLabelText("Nome da disciplina: Geografia"),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("Turma: 1º Médio A")).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPath(CREATED_LESSON.id))).toHaveLength(
				0,
			);
		});

		it("goes back from the created lesson to Minhas Aulas on the day that was selected, with the new lesson on it", async () => {
			acceptPost();
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: LESSONS_URL,
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Data das aulas" }),
			);
			await pickInNativePicker(localDay(TOMORROW));
			await fireEvent.press(button("Nova aula"));
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await sendLesson();
			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_LESSON_URL),
			);

			// O formulário saiu da pilha: voltar da aula criada leva direto a Minhas Aulas.
			await fireEvent.press(
				await screen.findByRole("button", { name: "Voltar" }),
			);

			await waitFor(() => expect(router.getPathname()).toBe(LESSONS_URL));
			expect(
				await screen.findByRole("header", {
					name: "Minhas aulas em 15 de setembro",
				}),
			).toBeOnTheScreen();
			expect(
				await screen.findByRole("link", {
					name: "Geografia, 1º Médio A, Amanhã, 15 de setembro, 10:00 - 10:50",
				}),
			).toBeOnTheScreen();
			expect(
				api.requestsTo("GET", lessonsPagePath(dayWindow(TOMORROW))),
			).toHaveLength(2);
		});

		it("shows progress on the button and does not send twice", async () => {
			const postGate = deferred<FakeApiResponse>();
			api.on("POST", LESSONS_PATH, () => postGate.promise);
			const { router } = await openLoadedForm();

			await sendLesson();

			await waitFor(() => expect(button(SUBMIT_LABEL)).toBeBusy());
			expect(button(SUBMIT_LABEL)).toBeDisabled();
			await fireEvent.press(button(SUBMIT_LABEL));
			expect(postRequests()).toHaveLength(1);
			expect(router.getPathname()).toBe(NEW_LESSON_URL);

			await act(async () =>
				postGate.resolve({ status: 201, body: CREATED_LESSON }),
			);

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_LESSON_URL),
			);
		});
	});

	describe("API errors", () => {
		it("puts the VALIDATION details on the fields and stays on the form", async () => {
			api.on("POST", LESSONS_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					starts_at: ["Já existe uma aula neste horário."],
					class_group: ["Turma não encontrada."],
				}),
			);
			const { router } = await openLoadedForm();

			await sendLesson();

			expect(
				await screen.findByText("Já existe uma aula neste horário."),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveProp(
				"accessibilityHint",
				"Turma não encontrada.",
			);
			expect(button(START_LABEL)).toHaveProp(
				"accessibilityHint",
				"Já existe uma aula neste horário.",
			);
			expect(router.getPathname()).toBe(NEW_LESSON_URL);
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Geografia",
			);
		});

		it("shows in the form alert a refusal of a field the form does not have", async () => {
			api.on("POST", LESSONS_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					title: ["Informe o título ou a disciplina."],
				}),
			);
			await openLoadedForm();

			await sendLesson();

			expect(
				await screen.findByRole("alert", {
					name: "Informe o título ou a disciplina.",
				}),
			).toBeOnTheScreen();
		});

		it("says there is no connection, keeps what was typed and lets it be sent again", async () => {
			api.failNetwork("POST", LESSONS_PATH);
			const { router } = await openLoadedForm();

			await sendLesson();

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe(NEW_LESSON_URL);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				"1º Médio A",
			);
			expect(button(DATE_LABEL)).toHaveAccessibilityValue({
				text: "15/09/2026",
			});

			acceptPost();
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_LESSON_URL),
			);
			expect(postRequests()).toHaveLength(2);
		});

		it("never shows the error code or the status", async () => {
			api.on("POST", LESSONS_PATH, () => ({ status: 500, body: "boom" }));
			await openLoadedForm();

			await sendLesson();

			const alert = await screen.findByRole("alert");
			expect(alert).not.toHaveTextContent(/500|UNEXPECTED_RESPONSE|INTERNAL/);
		});
	});

	describe("offline", () => {
		it("opens the form with the cached plans and the notice that creating needs connection", async () => {
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
			onlineManager.setOnline(false);
			await openLoadedForm();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(0);
		});
	});

	describe("offline submit", () => {
		function cachePlans() {
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		}

		it("disables Criar aula without connection, keeping the fields editable and what was typed", async () => {
			cachePlans();
			onlineManager.setOnline(false);
			const { router } = await openLoadedForm();

			await sendLesson();

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(postRequests()).toHaveLength(0);
			expect(router.getPathname()).toBe(NEW_LESSON_URL);
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				CREATED_LESSON.subject,
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				CREATED_LESSON.class_group,
			);
		});

		it("sends what was typed offline once the connection is back", async () => {
			cachePlans();
			onlineManager.setOnline(false);
			const { router } = await openLoadedForm();
			await fillLesson();
			acceptPost();

			await act(async () => onlineManager.setOnline(true));
			expect(button(SUBMIT_LABEL)).toBeEnabled();
			await fireEvent.press(button(SUBMIT_LABEL));

			await waitFor(() =>
				expect(router.getPathname()).toBe(CREATED_LESSON_URL),
			);
			expect(postRequests()).toHaveLength(1);
		});

		it("disables Criar aula when the connection drops with the form open", async () => {
			await openLoadedForm();
			expect(button(SUBMIT_LABEL)).toBeEnabled();

			await act(async () => onlineManager.setOnline(false));

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("navigation", () => {
		it("goes back to Minhas Aulas from the back arrow, without creating anything", async () => {
			const router = await renderRouter(APP_DIRECTORY, {
				initialUrl: LESSONS_URL,
			});
			await fireEvent.press(
				await screen.findByRole("button", { name: "Nova aula" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe(LESSONS_URL);
			expect(postRequests()).toHaveLength(0);
		});
	});
});
