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
	instantAt,
	lessonPath,
	PHILOSOPHY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	lessonPlansPage,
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
const SCREEN_TITLE = "Editar Aula";
const SUBJECT_LABEL = "Nome da disciplina";
const CLASS_LABEL = "Turma";
const DATE_LABEL = "Data da aula";
const START_LABEL = "Hora de Início";
const END_LABEL = "Hora de Término";
const PLAN_LABEL = "Plano de aula";
const SUBMIT_LABEL = "Salvar alterações";
const CANCELED_LESSON_MESSAGE =
	"Esta aula foi cancelada e não pode ser editada.";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";
const UNKNOWN_ID = "ee000000-0000-4000-8000-00000000ffff";

function lessonUrl(lesson: Pick<Lesson, "id">) {
	return `/lesson-plans/lessons/${lesson.id}`;
}

function editUrl(lesson: Pick<Lesson, "id">) {
	return `${lessonUrl(lesson)}/edit`;
}

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openEdition(lesson: Pick<Lesson, "id">) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: editUrl(lesson) });
	await router;
	await screen.findAllByRole("header", { name: SCREEN_TITLE });
	return { router };
}

async function openLoadedForm(lesson: Lesson) {
	const opened = await openEdition(lesson);
	await screen.findByRole("button", { name: SUBMIT_LABEL });
	return opened;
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

async function save() {
	await fireEvent.press(button(SUBMIT_LABEL));
}

describe("edit lesson screen", () => {
	let api: FakeApi;

	function patchRequests(lesson: Lesson) {
		return api.requestsTo("PATCH", lessonPath(lesson.id));
	}

	// O backend de mentira aceita a alteração e passa a devolver a aula já alterada.
	function acceptPatch(lesson: Lesson, changed: Partial<Lesson> = {}) {
		api.on("PATCH", lessonPath(lesson.id), () => {
			// A API devolve o objeto inteiro, já alterado.
			const updated = { ...lesson, ...changed };
			serveLessons(api, [updated]);
			return { status: 200, body: updated };
		});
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
	});

	describe("form", () => {
		it("names the screen in the header and in the content, as in the design", async () => {
			await openLoadedForm(PHILOSOPHY);

			expect(
				screen.getAllByRole("header", { name: SCREEN_TITLE }),
			).toHaveLength(2);
		});

		it("opens filled with the lesson, in local time, with the save button", async () => {
			await openLoadedForm(PHILOSOPHY);

			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Filosofia",
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				"3º Médio B",
			);
			expect(button(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
			expect(button(START_LABEL)).toHaveAccessibilityValue({ text: "07:30" });
			expect(button(END_LABEL)).toHaveAccessibilityValue({ text: "09:10" });
			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: ETHICS.title });
			expect(button(SUBMIT_LABEL)).toBeEnabled();
		});

		it("shows the placeholder for a lesson without plan", async () => {
			await openLoadedForm(HISTORY);

			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: "Selecionar" });
		});
	});

	describe("loading and error", () => {
		it("announces the loading until the lesson arrives", async () => {
			const lessonGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPath(PHILOSOPHY.id), () => lessonGate.promise);
			await openEdition(PHILOSOPHY);

			expect(
				await screen.findByRole("progressbar", { name: "Carregando aula" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();

			await act(async () =>
				lessonGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
		});

		it("keeps loading, without a form, while the lesson plans have not arrived", async () => {
			const plansGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(), () => plansGate.promise);
			await openEdition(PHILOSOPHY);
			await waitFor(() =>
				expect(api.requestsTo("GET", lessonPath(PHILOSOPHY.id))).toHaveLength(
					1,
				),
			);

			expect(
				screen.getByRole("progressbar", { name: "Carregando aula" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();

			await act(async () =>
				plansGate.resolve({
					status: 200,
					body: lessonPlansPage([COLD_WAR, ETHICS]),
				}),
			);

			expect(
				await screen.findByRole("button", { name: SUBMIT_LABEL }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: ETHICS.title });
		});

		it("says the lesson was not found, without a form", async () => {
			api.on("GET", lessonPath(UNKNOWN_ID), () =>
				errorResponse(404, "NOT_FOUND", "Aula não encontrada."),
			);
			await openEdition({ id: UNKNOWN_ID });

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Aula não encontrada.",
			);
			expect(button("Tentar novamente")).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();
		});

		it("opens the cached lesson without connection, with the notice that editing needs connection", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
			]);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
			onlineManager.setOnline(false);
			await openLoadedForm(PHILOSOPHY);

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Filosofia",
			);
		});
	});

	describe("offline submit", () => {
		function cacheLessonAndPlans() {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
			]);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		}

		it("disables Salvar alterações without connection, keeping the fields editable and what was typed", async () => {
			cacheLessonAndPlans();
			onlineManager.setOnline(false);
			await openLoadedForm(PHILOSOPHY);

			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Filosofia Política",
			);
			await save();

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Filosofia Política",
			);
		});

		it("saves what was typed offline once the connection is back", async () => {
			cacheLessonAndPlans();
			onlineManager.setOnline(false);
			const { router } = await openLoadedForm(PHILOSOPHY);
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Filosofia Política",
			);
			acceptPatch(PHILOSOPHY);

			await act(async () => onlineManager.setOnline(true));
			await save();

			await waitFor(() => expect(patchRequests(PHILOSOPHY)).toHaveLength(1));
			expect(patchRequests(PHILOSOPHY)[0].body).toMatchObject({
				subject: "Filosofia Política",
			});
			await waitFor(() =>
				expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY)),
			);
		});
	});

	describe("canceled lesson", () => {
		it("says it cannot be edited and shows no form", async () => {
			await openEdition(CANCELED_BIOLOGY);

			expect(
				await screen.findByText(CANCELED_LESSON_MESSAGE),
			).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: SUBMIT_LABEL })).toBeNull();
			expect(screen.queryByLabelText(SUBJECT_LABEL)).toBeNull();
			expect(patchRequests(CANCELED_BIOLOGY)).toHaveLength(0);
		});
	});

	describe("save", () => {
		it("patches the fields of the form in UTC, with the class in class_group, without the title and the room", async () => {
			acceptPatch(PHILOSOPHY);
			await openLoadedForm(PHILOSOPHY);
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Filosofia Política",
			);
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				"3º Médio C",
			);
			await pick(DATE_LABEL, new Date(2026, 8, 16, 18, 0));
			await pick(START_LABEL, new Date(2026, 0, 1, 22, 30));
			await pick(END_LABEL, new Date(2026, 0, 1, 23, 20));
			await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));
			await fireEvent.press(
				await screen.findByRole("radio", { name: COLD_WAR.title }),
			);

			await save();

			await waitFor(() => expect(patchRequests(PHILOSOPHY)).toHaveLength(1));
			expect(patchRequests(PHILOSOPHY)[0].body).toEqual({
				subject: "Filosofia Política",
				class_group: "3º Médio C",
				starts_at: instantAt(2, 22, 30),
				ends_at: instantAt(2, 23, 20),
				lesson_plan_id: COLD_WAR.id,
			});
		});

		it("sends the lesson as it was when nothing is changed", async () => {
			acceptPatch(HISTORY);
			await openLoadedForm(HISTORY);

			await save();

			await waitFor(() => expect(patchRequests(HISTORY)).toHaveLength(1));
			expect(patchRequests(HISTORY)[0].body).toEqual({
				subject: HISTORY.subject,
				class_group: HISTORY.class_group,
				starts_at: HISTORY.starts_at,
				ends_at: HISTORY.ends_at,
				lesson_plan_id: null,
			});
		});

		it("goes to the data of the lesson, already updated, when opened straight from a link", async () => {
			acceptPatch(PHILOSOPHY, { subject: "Filosofia Política" });
			const { router } = await openLoadedForm(PHILOSOPHY);
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Filosofia Política",
			);

			await save();

			await waitFor(() =>
				expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY)),
			);
			expect(
				await screen.findByLabelText("Nome da disciplina: Filosofia Política"),
			).toBeOnTheScreen();
		});

		it("goes back to the data of the lesson it was opened from", async () => {
			acceptPatch(PHILOSOPHY, { class_group: "3º Médio C" });
			const router = renderRouter(APP_DIRECTORY, {
				initialUrl: lessonUrl(PHILOSOPHY),
			});
			await router;
			await fireEvent.press(
				await screen.findByRole("button", { name: "Editar aula" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				"3º Médio C",
			);

			await save();

			await waitFor(() =>
				expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY)),
			);
			expect(
				await screen.findByLabelText("Turma: 3º Médio C • Sala 14"),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Dados da Aula" }),
			).toBeOnTheScreen();
		});

		it("shows progress on the button and does not send twice", async () => {
			const patchGate = deferred<FakeApiResponse>();
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () => patchGate.promise);
			const { router } = await openLoadedForm(PHILOSOPHY);

			await save();

			await waitFor(() => expect(button(SUBMIT_LABEL)).toBeBusy());
			expect(button(SUBMIT_LABEL)).toBeDisabled();
			await save();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(1);
			expect(router.getPathname()).toBe(editUrl(PHILOSOPHY));

			await act(async () =>
				patchGate.resolve({ status: 200, body: PHILOSOPHY }),
			);

			await waitFor(() =>
				expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY)),
			);
		});
	});

	describe("validation and API errors", () => {
		it("refuses an end time before the start time without calling the API", async () => {
			await openLoadedForm(PHILOSOPHY);
			await pick(END_LABEL, new Date(2026, 0, 1, 7, 0));

			await save();

			expect(
				await screen.findByText(
					"A hora de término deve ser depois da hora de início",
				),
			).toBeOnTheScreen();
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});

		it("puts the VALIDATION details on the fields and stays on the form", async () => {
			api.on("PATCH", lessonPath(PHILOSOPHY.id), () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					ends_at: ["O término deve ser depois do início."],
				}),
			);
			const { router } = await openLoadedForm(PHILOSOPHY);

			await save();

			expect(
				await screen.findByText("O término deve ser depois do início."),
			).toBeOnTheScreen();
			expect(button(END_LABEL)).toHaveProp(
				"accessibilityHint",
				"O término deve ser depois do início.",
			);
			expect(router.getPathname()).toBe(editUrl(PHILOSOPHY));
		});

		it("says there is no connection and keeps the changes on the form", async () => {
			api.failNetwork("PATCH", lessonPath(PHILOSOPHY.id));
			const { router } = await openLoadedForm(PHILOSOPHY);
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Filosofia Política",
			);

			await save();

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Filosofia Política",
			);
			expect(router.getPathname()).toBe(editUrl(PHILOSOPHY));
			expect(button(SUBMIT_LABEL)).toBeEnabled();
		});
	});

	describe("navigation", () => {
		it("goes back to the data of the lesson from the back arrow, without saving", async () => {
			const router = renderRouter(APP_DIRECTORY, {
				initialUrl: lessonUrl(PHILOSOPHY),
			});
			await router;
			await fireEvent.press(
				await screen.findByRole("button", { name: "Editar aula" }),
			);
			await screen.findByRole("button", { name: SUBMIT_LABEL });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe(lessonUrl(PHILOSOPHY));
			expect(patchRequests(PHILOSOPHY)).toHaveLength(0);
		});
	});
});
