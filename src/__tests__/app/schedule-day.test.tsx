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
import type { Activity, Lesson } from "@/api/schedule";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	ACTIVITIES_PATH,
	activitiesPagePath,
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
	CANCELED_BIOLOGY,
	dayWindow,
	freezeDateAt,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonListRequests,
	lessonPath,
	lessonsPage,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
	weekWindow,
} from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	lessonPlansPagePath,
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
const LIST_TEST_ID = "schedule-day-list";
const LOADING_LABEL = "Carregando compromissos do dia";
const NO_LESSONS = "Nenhuma aula neste dia.";
const NO_ACTIVITIES = "Nenhuma atividade neste dia.";

// "Agora" dos testes é segunda-feira, 14 de setembro de 2026, 10h.
const TODAY_URL = "/schedule/day/2026-09-14";
const TODAY_TITLE = "Segunda, 14 de setembro";
const TOMORROW_URL = "/schedule/day/2026-09-15";

/** Atividade de hoje, às 7h, antes das outras: a lista vai pelo horário, e não pela ordem da API. */
const EARLY_CALL: Activity = {
	...PARENTS_MEETING,
	id: "aa000000-0000-4000-8000-0000000000d1",
	title: "Ligar para a coordenação",
	starts_at: instantAt(0, 7, 0),
};

/** Atividade da última hora de ontem: fica fora do dia de hoje. */
const LATE_YESTERDAY: Activity = {
	...PARENTS_MEETING,
	id: "aa000000-0000-4000-8000-0000000000d2",
	title: "Planejar a semana",
	starts_at: instantAt(-1, 23, 59),
};

/** Aula do mês que vem: não está no dia nem na semana. */
const NEXT_MONTH_GEOGRAPHY: Lesson = {
	...SOCIOLOGY,
	id: "ee000000-0000-4000-8000-0000000000d4",
	lesson_plan: null,
	subject: "Geografia",
	starts_at: instantAt(30, 7, 30),
	ends_at: instantAt(30, 9, 10),
};

/** Atividade de hoje vinculada à aula do mês que vem. */
const LINKED_TO_NEXT_MONTH: Activity = {
	...READING,
	id: "aa000000-0000-4000-8000-0000000000d3",
	lesson: NEXT_MONTH_GEOGRAPHY.id,
	title: "Revisar o relevo",
	starts_at: instantAt(0, 18, 0),
};

const DAY_LESSONS: Lesson[] = [PHILOSOPHY, HISTORY, CANCELED_BIOLOGY];
const ALL_LESSONS: Lesson[] = [...DAY_LESSONS, SOCIOLOGY];
const ALL_ACTIVITIES: Activity[] = [
	EXERCISES,
	PARENTS_MEETING,
	READING,
	LATE_YESTERDAY,
	EARLY_CALL,
];

async function openDay(initialUrl = TODAY_URL) {
	const router = await renderRouter(APP_DIRECTORY, { initialUrl });
	await screen.findAllByRole("tab");
	return { router };
}

async function openLoadedDay(initialUrl = TODAY_URL) {
	const opened = await openDay(initialUrl);
	await screen.findByTestId(LIST_TEST_ID);
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function list() {
	return screen.getByTestId(LIST_TEST_ID);
}

function itemLabels() {
	return screen
		.queryAllByRole("link")
		.map((item) => String(item.props.accessibilityLabel));
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

describe("schedule day screen", () => {
	let api: FakeApi;

	function dayRequests() {
		return requestedLessonWindows(api).filter(
			(window) =>
				window.startsAfter === dayWindow().startsAfter &&
				window.startsBefore === dayWindow().startsBefore,
		);
	}

	function activityRequests() {
		return api.requestsToAnyQuery("GET", ACTIVITIES_PATH);
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveLessons(api, ALL_LESSONS);
		serveActivities(api, ALL_ACTIVITIES);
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

	describe("header", () => {
		it("names the day in full, without -feira, and keeps the Agenda tab selected", async () => {
			await openLoadedDay();

			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(selectedTabLabels()).toEqual(["Agenda"]);
		});

		it("goes back to the Agenda from the back arrow", async () => {
			const { router } = await openLoadedDay();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/schedule");
			expect(
				await screen.findByRole("header", { name: "Agenda" }),
			).toBeOnTheScreen();
		});

		it("sends a date that is not a day to the Agenda", async () => {
			const { router } = await openDay("/schedule/day/2026-02-30");

			expect(router.getPathname()).toBe("/schedule");
			expect(
				await screen.findByRole("header", { name: "Agenda" }),
			).toBeOnTheScreen();
		});
	});

	describe("loading", () => {
		it("announces the loading until the lessons of the day arrive", async () => {
			// A Agenda, por baixo na pilha, também busca a semana: nenhuma lista responde ainda.
			const lessonsGate = deferred<FakeApiResponse>();
			api.onAnyQuery("GET", LESSONS_PATH, () => lessonsGate.promise);
			await openDay();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();

			await act(async () =>
				lessonsGate.resolve({ status: 200, body: lessonsPage(DAY_LESSONS) }),
			);

			expect(await screen.findByTestId(LIST_TEST_ID)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("lists the lessons of the day under Aulas, by time, with the canceled one marked", async () => {
			await openLoadedDay();

			expect(screen.getByRole("header", { name: "Aulas" })).toBeOnTheScreen();
			expect(itemLabels().slice(0, 3)).toEqual([
				`Filosofia, 3º Médio B • Sala 14, ${ETHICS.title}, Hoje, 14 de setembro, 07:30 - 09:10`,
				"História, 2º Médio A • Sala 3, Hoje, 14 de setembro, 10:00 - 10:50",
				"Biologia, 1º Médio C • Laboratório, Cancelada, Hoje, 14 de setembro, 13:00 - 13:50",
			]);
		});

		it("asks the API for the lessons of the day, filtered by the server", async () => {
			await openLoadedDay();

			expect(dayRequests()).toHaveLength(1);
		});

		it("lists the activities of the day under Atividades, by time, leaving the other days out", async () => {
			await openLoadedDay();

			expect(
				screen.getByRole("header", { name: "Atividades" }),
			).toBeOnTheScreen();
			expect(itemLabels().slice(3)).toEqual([
				"Ligar para a coordenação, Avulsa, Hoje, 07:00, Não concluída",
				"Leitura Cap. 4, História – 2º Médio A • Sala 3, Hoje, 10:00, Não concluída",
				"Exercícios de ética, Filosofia – 3º Médio B • Sala 14, Hoje, 14:00, Concluída",
			]);
		});

		it("names the lesson of an activity linked to a lesson of another month, asking for it by id", async () => {
			serveLessons(api, [...ALL_LESSONS, NEXT_MONTH_GEOGRAPHY]);
			serveActivities(api, [LINKED_TO_NEXT_MONTH]);
			await openLoadedDay();

			await waitFor(() =>
				expect(itemLabels().slice(3)).toEqual([
					"Revisar o relevo, Geografia – 3º Médio B • Sala 14, Hoje, 18:00, Não concluída",
				]),
			);
			expect(
				api.requestsTo("GET", lessonPath(NEXT_MONTH_GEOGRAPHY.id)),
			).toHaveLength(1);
		});

		it("gives the + button the date of the day for a new lesson", async () => {
			const { router } = await openLoadedDay(TOMORROW_URL);

			await fireEvent.press(button("Cadastrar"));
			await fireEvent.press(
				screen.getByRole("menuitem", { name: "Nova aula" }),
			);

			expect(router.getPathname()).toBe("/lesson-plans/lessons/new");
			expect(router.getSearchParams()).toEqual({ date: "2026-09-15" });
			await screen.findByRole("button", { name: "Criar aula" });
			expect(
				screen.getByRole("button", {
					name: "Data da aula",
					includeHiddenElements: true,
				}),
			).toHaveAccessibilityValue({ text: "15/09/2026" });
		});

		it("gives the + button the date of the day for a new activity", async () => {
			const { router } = await openLoadedDay(TOMORROW_URL);

			await fireEvent.press(button("Cadastrar"));
			await fireEvent.press(
				screen.getByRole("menuitem", { name: "Nova atividade" }),
			);

			expect(router.getPathname()).toBe("/lesson-plans/activities/new");
			expect(router.getSearchParams()).toEqual({ date: "2026-09-15" });
		});
	});

	describe("empty", () => {
		it("says each section is empty on its own", async () => {
			serveActivities(api, []);
			await openLoadedDay(TOMORROW_URL);

			expect(screen.queryByText(NO_LESSONS)).toBeNull();
			expect(screen.getByText(NO_ACTIVITIES)).toBeOnTheScreen();
			expect(itemLabels()).toHaveLength(1);
		});

		it("says there is nothing on a free day, in both sections", async () => {
			await openLoadedDay("/schedule/day/2026-09-19");

			expect(screen.getByText(NO_LESSONS)).toBeOnTheScreen();
			expect(screen.getByText(NO_ACTIVITIES)).toBeOnTheScreen();
			expect(itemLabels()).toEqual([]);
		});
	});

	describe("error", () => {
		it("shows the backend message and loads the day when the retry works", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às aulas."),
			);
			await openDay();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às aulas.",
			);
			serveLessons(api, ALL_LESSONS);

			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByTestId(LIST_TEST_ID)).toBeOnTheScreen();
			expect(screen.queryByText("Você não tem acesso às aulas.")).toBeNull();
		});

		it("shows the error when the activities cannot be loaded", async () => {
			api.on("GET", activitiesPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às atividades."),
			);
			await openDay();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às atividades.",
			);
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.on("GET", lessonPlansPagePath(), () => ({
				status: 500,
				body: "nope",
			}));
			await openDay();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/500|UNEXPECTED_RESPONSE/);
		});
	});

	describe("offline", () => {
		// O que uma visita anterior à Agenda e a Minhas Atividades, com rede, deixou em cache.
		function cacheWeekActivitiesAndPlans() {
			queryClient.setQueryData(
				queryKeys.lessonsInWindow(weekWindow()),
				ALL_LESSONS,
			);
			queryClient.setQueryData(queryKeys.activitiesList("all"), ALL_ACTIVITIES);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		}

		it("opens the day out of the week in cache, with the notice, without calling the API", async () => {
			cacheWeekActivitiesAndPlans();
			onlineManager.setOnline(false);

			await openLoadedDay();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(itemLabels()).toHaveLength(6);
			expect(lessonListRequests(api)).toHaveLength(0);
			expect(activityRequests()).toHaveLength(0);
		});

		it("says there is no connection when the day is not in cache", async () => {
			onlineManager.setOnline(false);

			await openDay();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(lessonListRequests(api)).toHaveLength(0);
		});

		it("disables the + button and does not start a refresh that could never finish", async () => {
			cacheWeekActivitiesAndPlans();
			onlineManager.setOnline(false);
			await openLoadedDay();

			await fireEvent(list(), "refresh");

			expect(button("Cadastrar")).toBeDisabled();
			expect(list()).toHaveProp("refreshing", false);
			expect(lessonListRequests(api)).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again for the day and shows what changed", async () => {
			await openLoadedDay();
			serveLessons(api, [HISTORY]);
			serveActivities(api, []);

			await fireEvent(list(), "refresh");

			await waitFor(() =>
				expect(itemLabels()).toEqual([
					"História, 2º Médio A • Sala 3, Hoje, 14 de setembro, 10:00 - 10:50",
				]),
			);
			expect(screen.getByText(NO_ACTIVITIES)).toBeOnTheScreen();
			expect(dayRequests()).toHaveLength(2);
			expect(activityRequests()).toHaveLength(2);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("navigation", () => {
		it("opens the data of the pressed lesson, with Planos de Aula below it", async () => {
			const { router } = await openLoadedDay();

			await fireEvent.press(screen.getByRole("link", { name: /^História, / }));

			expect(router.getPathname()).toBe(`/lesson-plans/lessons/${HISTORY.id}`);
			expect(
				await screen.findByRole("header", { name: "Dados da Aula" }),
			).toBeOnTheScreen();
			await fireEvent.press(button("Voltar"));
			expect(router.getPathname()).toBe("/lesson-plans");
		});

		it("opens the pressed activity", async () => {
			const { router } = await openLoadedDay();

			await fireEvent.press(
				screen.getByRole("link", { name: /^Leitura Cap. 4, / }),
			);

			expect(router.getPathname()).toBe(
				`/lesson-plans/activities/${READING.id}`,
			);
		});
	});
});
