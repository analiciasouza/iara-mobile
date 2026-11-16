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
	CANCELED_BIOLOGY,
	freezeDateAt,
	HISTORY,
	instantAt,
	LESSONS_PATH,
	lessonListRequests,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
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
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const SCHEDULE_URL = "/schedule";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const LIST_TEST_ID = "schedule-list";
const SCREEN_TITLE = "Agenda";
const LOADING_LABEL = "Carregando agenda";
const TODAY_TITLE = "Compromissos de hoje";
const SELECTED_DAY_TITLE = "Compromissos do dia";
const UPCOMING_TITLE = "Próximas aulas";
const PREVIOUS_WEEK_LABEL = "Semana anterior";
const NEXT_WEEK_LABEL = "Próxima semana";
const NOTHING_TODAY = "Nenhum compromisso hoje.";
const NOTHING_ON_SELECTED_DAY = "Nenhum compromisso neste dia.";
const NO_OTHER_LESSONS_THIS_WEEK = "Nenhuma outra aula nesta semana.";
const NO_LESSONS_THIS_WEEK = "Nenhuma aula nesta semana.";
const FORBIDDEN_MESSAGE = "Você não tem acesso às aulas.";

// "Agora" dos testes é segunda-feira, 14 de setembro de 2026, 10h: a semana de hoje vai de 14 a 20.
const CURRENT_WEEK = "Semana de 14 de setembro a 20 de setembro";
const NEXT_WEEK = "Semana de 21 de setembro a 27 de setembro";
const PREVIOUS_WEEK = "Semana de 7 de setembro a 13 de setembro";

/** Último horário da semana de hoje: domingo, 20 de setembro, 23h30. */
const SUNDAY_NIGHT_MATH: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-0000000000b1",
	subject: "Matemática",
	starts_at: instantAt(6, 23, 30),
	ends_at: instantAt(7, 0, 20),
};

/** Primeiro minuto da semana seguinte: segunda-feira, 21 de setembro, 0h. */
const NEXT_MONDAY_CHEMISTRY: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-0000000000b2",
	subject: "Química",
	starts_at: instantAt(7, 0, 0),
	ends_at: instantAt(7, 0, 50),
};

const NEXT_WEEK_GEOGRAPHY: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-0000000000b3",
	subject: "Geografia",
	lesson_plan: VARGAS_ERA.id,
	starts_at: instantAt(9, 8, 0),
	ends_at: instantAt(9, 8, 50),
};

const NEXT_WEEK_CANCELED_ARTS: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-0000000000b4",
	subject: "Artes",
	is_canceled: true,
	starts_at: instantAt(8, 14, 0),
	ends_at: instantAt(8, 14, 50),
};

/** Sexta-feira da semana passada, 11 de setembro. */
const LAST_FRIDAY_PHYSICS: Lesson = {
	...HISTORY,
	id: "ee000000-0000-4000-8000-0000000000b5",
	subject: "Física",
	starts_at: instantAt(-3, 9, 0),
	ends_at: instantAt(-3, 9, 50),
};

const DEFAULT_LESSONS = [PHILOSOPHY, SOCIOLOGY, HISTORY, CANCELED_BIOLOGY];

const TODAY_LABEL = "Hoje, Segunda-feira, 14 de setembro";
const TUESDAY_LABEL = "Terça-feira, 15 de setembro";

const READING_LABEL =
	"Leitura Cap. 4, História – 2º Médio A • Sala 3, Hoje, 10:00, Não concluída";
const EXERCISES_LABEL =
	"Exercícios de ética, Filosofia – 3º Médio B • Sala 14, Hoje, 14:00, Concluída";
const PARENTS_MEETING_LABEL =
	"Reunião de pais, Avulsa, Amanhã, 16:00, Não concluída";

/** Atividade de quarta-feira, 23 de setembro, vinculada a uma aula de outra semana. */
const NEXT_WEEK_ESSAY: Activity = {
	...READING,
	id: "aa000000-0000-4000-8000-0000000000b1",
	title: "Redação",
	lesson: LAST_FRIDAY_PHYSICS.id,
	starts_at: instantAt(9, 9, 0),
};

async function openSchedule() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: SCHEDULE_URL,
	});
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

async function openLoadedSchedule() {
	const opened = await openSchedule();
	await screen.findByTestId(LIST_TEST_ID);
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function list() {
	return screen.getByTestId(LIST_TEST_ID);
}

function cardLabels() {
	return screen
		.queryAllByRole("link")
		.map((card) => String(card.props.accessibilityLabel));
}

function cardOf(lesson: Lesson) {
	return screen.getByRole("link", { name: new RegExp(`^${lesson.subject},`) });
}

function summary(count: number) {
	return count === 1
		? "Você possui o total de 1 aula programada para essa semana"
		: `Você possui o total de ${count} aulas programadas para essa semana`;
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

function fetchedUrls() {
	return (globalThis.fetch as jest.Mock).mock.calls.map(([url]) => String(url));
}

async function goToNextWeek(times = 1) {
	for (let step = 0; step < times; step += 1) {
		await fireEvent.press(button(NEXT_WEEK_LABEL));
		// A semana nova chega da API: a seguinte só é pedida depois que ela termina.
		await waitFor(() => expect(queryClient.isFetching()).toBe(0));
	}
}

describe("schedule screen", () => {
	let api: FakeApi;

	function lessonRequests() {
		return lessonListRequests(api);
	}

	// O que uma visita anterior, com rede, deixou em cache: a semana de hoje, e as outras dadas.
	function cacheLessonsAndPlans(otherWeeks: Map<number, Lesson[]> = new Map()) {
		queryClient.setQueryData(
			queryKeys.lessonsInWindow(weekWindow()),
			DEFAULT_LESSONS,
		);
		for (const [weeksFromThis, lessons] of otherWeeks) {
			queryClient.setQueryData(
				queryKeys.lessonsInWindow(weekWindow(weeksFromThis)),
				lessons,
			);
		}
		queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		queryClient.setQueryData(queryKeys.activitiesList("all"), [READING]);
	}

	function activityRequests() {
		return api.requestsTo("GET", activitiesPagePath());
	}

	async function selectDay(label: string) {
		await fireEvent.press(screen.getByRole("button", { name: label }));
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveLessons(api, DEFAULT_LESSONS);
		serveLessonPlans(api, [COLD_WAR, ETHICS, VARGAS_ERA]);
		serveActivities(api, []);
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
		it("announces the loading until the lessons arrive", async () => {
			const listGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(weekWindow()), () => listGate.promise);
			await openSchedule();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();

			await act(async () =>
				listGate.resolve({ status: 200, body: lessonsPage(DEFAULT_LESSONS) }),
			);

			expect(await screen.findByTestId(LIST_TEST_ID)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("sums up the lessons of the week, leaving the canceled one out", async () => {
			await openLoadedSchedule();

			expect(screen.getByText(summary(3))).toBeOnTheScreen();
		});

		it("uses the singular when the week has a single lesson", async () => {
			serveLessons(api, [SOCIOLOGY]);
			await openLoadedSchedule();

			expect(screen.getByText(summary(1))).toBeOnTheScreen();
		});

		it("shows the month of the week and the strip of days, with today highlighted", async () => {
			await openLoadedSchedule();

			expect(
				screen.getByRole("header", { name: "Setembro 2026" }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(CURRENT_WEEK)).toBeOnTheScreen();
			expect(screen.getByRole("button", { name: TODAY_LABEL })).toBeSelected();
			expect(
				screen.getByRole("button", { name: "Domingo, 20 de setembro" }),
			).not.toBeSelected();
		});

		it("lists today's lessons under Compromissos de hoje, with today in full", async () => {
			await openLoadedSchedule();

			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByText("14 de setembro de 2026")).toBeOnTheScreen();
			expect(cardLabels().slice(0, 3)).toEqual([
				`Filosofia, 3º Médio B • Sala 14, ${ETHICS.title}, Hoje, 14 de setembro, 07:30 - 09:10`,
				"História, 2º Médio A • Sala 3, Hoje, 14 de setembro, 10:00 - 10:50",
				"Biologia, 1º Médio C • Laboratório, Cancelada, Hoje, 14 de setembro, 13:00 - 13:50",
			]);
		});

		it("keeps a canceled lesson on the list, marked in text", async () => {
			await openLoadedSchedule();

			expect(cardOf(CANCELED_BIOLOGY)).toBeOnTheScreen();
			expect(screen.getAllByText("Cancelada")).toHaveLength(1);
		});

		it("lists the rest of the week, from tomorrow to Sunday, under Próximas aulas", async () => {
			serveLessons(api, [
				SUNDAY_NIGHT_MATH,
				...DEFAULT_LESSONS,
				NEXT_MONDAY_CHEMISTRY,
			]);
			await openLoadedSchedule();

			expect(
				screen.getByRole("header", { name: UPCOMING_TITLE }),
			).toBeOnTheScreen();
			expect(cardLabels().slice(3)).toEqual([
				`Sociologia, 3º Médio B • Sala 14, ${COLD_WAR.title}, Amanhã, 15 de setembro, 07:30 - 09:10`,
				"Matemática, 2º Médio A • Sala 3, Domingo, 20 de setembro, 23:30 - 00:20",
			]);
			expect(screen.getByText(summary(4))).toBeOnTheScreen();
		});

		it("asks the API once for the lessons of the week, from Monday to Sunday, and once for the activities", async () => {
			await openLoadedSchedule();

			expect(requestedLessonWindows(api)).toEqual([weekWindow()]);
			expect(
				fetchedUrls().filter((url) => url.includes(LESSONS_PATH)),
			).toHaveLength(1);
			expect(
				fetchedUrls().filter((url) => url.includes(ACTIVITIES_PATH)),
			).toHaveLength(1);
		});

		it("has no chip for a lesson whose plan is not among the loaded plans", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			await openLoadedSchedule();

			expect(screen.queryByText(ETHICS.title)).toBeNull();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
		});
	});

	describe("selected day", () => {
		it("lists today's activities among today's lessons, in time order", async () => {
			serveActivities(api, [EXERCISES, READING, PARENTS_MEETING]);
			await openLoadedSchedule();

			expect(cardLabels().slice(0, 5)).toEqual([
				`Filosofia, 3º Médio B • Sala 14, ${ETHICS.title}, Hoje, 14 de setembro, 07:30 - 09:10`,
				"História, 2º Médio A • Sala 3, Hoje, 14 de setembro, 10:00 - 10:50",
				READING_LABEL,
				"Biologia, 1º Médio C • Laboratório, Cancelada, Hoje, 14 de setembro, 13:00 - 13:50",
				EXERCISES_LABEL,
			]);
			expect(
				screen.queryByRole("link", { name: PARENTS_MEETING_LABEL }),
			).toBeNull();
		});

		it("shows the lessons and activities of the pressed day, leaving it out of Próximas aulas", async () => {
			serveLessons(api, [...DEFAULT_LESSONS, SUNDAY_NIGHT_MATH]);
			serveActivities(api, [READING, PARENTS_MEETING]);
			await openLoadedSchedule();

			await selectDay(TUESDAY_LABEL);

			expect(
				screen.getByRole("button", { name: TUESDAY_LABEL }),
			).toBeSelected();
			expect(
				screen.getByRole("button", { name: TODAY_LABEL }),
			).not.toBeSelected();
			expect(
				screen.getByRole("header", { name: SELECTED_DAY_TITLE }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: TODAY_TITLE })).toBeNull();
			expect(screen.getByText("15 de setembro de 2026")).toBeOnTheScreen();
			expect(cardLabels()).toEqual([
				`Sociologia, 3º Médio B • Sala 14, ${COLD_WAR.title}, Amanhã, 15 de setembro, 07:30 - 09:10`,
				PARENTS_MEETING_LABEL,
				"Matemática, 2º Médio A • Sala 3, Domingo, 20 de setembro, 23:30 - 00:20",
			]);
			// O dia é recortado do que já chegou: tocar num dia não pede nada à API.
			expect(lessonRequests()).toHaveLength(1);
			expect(activityRequests()).toHaveLength(1);
		});

		it("says the pressed day has nothing", async () => {
			await openLoadedSchedule();

			await selectDay("Quarta-feira, 16 de setembro");

			expect(screen.getByText(NOTHING_ON_SELECTED_DAY)).toBeOnTheScreen();
			expect(screen.queryByText(NOTHING_TODAY)).toBeNull();
		});

		it("goes back to today's section when today is pressed again", async () => {
			await openLoadedSchedule();
			await selectDay(TUESDAY_LABEL);

			await selectDay(TODAY_LABEL);

			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
			expect(cardOf(SOCIOLOGY)).toBeOnTheScreen();
		});

		it("names the lesson of an activity linked to a lesson of another week", async () => {
			serveLessons(api, [LAST_FRIDAY_PHYSICS, NEXT_WEEK_GEOGRAPHY]);
			api.on("GET", lessonPath(LAST_FRIDAY_PHYSICS.id), () => ({
				status: 200,
				body: LAST_FRIDAY_PHYSICS,
			}));
			serveActivities(api, [NEXT_WEEK_ESSAY]);
			await openLoadedSchedule();
			await goToNextWeek();

			await selectDay("Quarta-feira, 23 de setembro");

			expect(
				await screen.findByRole("link", {
					name: "Redação, Física – 2º Médio A • Sala 3, 23/09/2026, 09:00, Não concluída",
				}),
			).toBeOnTheScreen();
			expect(
				api.requestsTo("GET", lessonPath(LAST_FRIDAY_PHYSICS.id)),
			).toHaveLength(1);
		});

		it("opens the pressed activity", async () => {
			serveActivities(api, [READING]);
			const { router } = await openLoadedSchedule();

			await fireEvent.press(screen.getByRole("link", { name: READING_LABEL }));

			expect(router.getPathname()).toBe(
				`/lesson-plans/activities/${READING.id}`,
			);
			expect(api.requestsTo("GET", activityPath(READING.id))).toHaveLength(0);
		});

		it("goes back from the opened activity to Planos de Aula, where the activity lives", async () => {
			serveActivities(api, [READING]);
			const { router } = await openLoadedSchedule();
			await fireEvent.press(screen.getByRole("link", { name: READING_LABEL }));

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				await screen.findByRole("header", { name: "Planos de Aula" }),
			).toBeOnTheScreen();
		});

		it("shows the error when the activities cannot be loaded", async () => {
			api.on("GET", activitiesPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às atividades."),
			);
			await openSchedule();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às atividades.",
			);
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();
		});
	});

	describe("week navigation", () => {
		it("moves one week ahead, asking the API for it and selecting its Monday", async () => {
			serveLessons(api, [
				...DEFAULT_LESSONS,
				NEXT_MONDAY_CHEMISTRY,
				NEXT_WEEK_GEOGRAPHY,
				NEXT_WEEK_CANCELED_ARTS,
			]);
			await openLoadedSchedule();

			await goToNextWeek();

			expect(screen.getByLabelText(NEXT_WEEK)).toBeOnTheScreen();
			expect(screen.queryByLabelText(/^Hoje, /)).toBeNull();
			expect(
				screen.getByRole("button", { name: "Segunda-feira, 21 de setembro" }),
			).toBeSelected();
			expect(await screen.findByText(summary(2))).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: SELECTED_DAY_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByText("21 de setembro de 2026")).toBeOnTheScreen();
			expect(cardLabels()).toEqual([
				"Química, 2º Médio A • Sala 3, Segunda-feira, 21 de setembro, 00:00 - 00:50",
				"Artes, 2º Médio A • Sala 3, Cancelada, Terça-feira, 22 de setembro, 14:00 - 14:50",
				`Geografia, 2º Médio A • Sala 3, ${VARGAS_ERA.title}, Quarta-feira, 23 de setembro, 08:00 - 08:50`,
			]);
			expect(requestedLessonWindows(api)).toEqual([
				weekWindow(),
				weekWindow(1),
			]);
		});

		it("keeps the week shown until the new one arrives", async () => {
			const nextWeekGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(weekWindow(1)), () => nextWeekGate.promise);
			await openLoadedSchedule();

			await fireEvent.press(button(NEXT_WEEK_LABEL));

			expect(screen.getByLabelText(NEXT_WEEK)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
			expect(screen.getByText(summary(3))).toBeOnTheScreen();
			await act(async () =>
				nextWeekGate.resolve({
					status: 200,
					body: lessonsPage([NEXT_WEEK_GEOGRAPHY]),
				}),
			);
			expect(await screen.findByText(summary(1))).toBeOnTheScreen();
			expect(cardOf(NEXT_WEEK_GEOGRAPHY)).toBeOnTheScreen();
		});

		it("moves one week back and lists the whole week under Próximas aulas", async () => {
			serveLessons(api, [LAST_FRIDAY_PHYSICS, ...DEFAULT_LESSONS]);
			await openLoadedSchedule();

			await fireEvent.press(button(PREVIOUS_WEEK_LABEL));

			expect(screen.getByLabelText(PREVIOUS_WEEK)).toBeOnTheScreen();
			expect(await screen.findByText(summary(1))).toBeOnTheScreen();
			expect(cardLabels().slice(-1)).toEqual([
				"Física, 2º Médio A • Sala 3, Sexta-feira, 11 de setembro, 09:00 - 09:50",
			]);
		});

		it("comes back to the week of today, with today selected again", async () => {
			await openLoadedSchedule();
			await selectDay(TUESDAY_LABEL);
			await goToNextWeek();

			await fireEvent.press(button(PREVIOUS_WEEK_LABEL));

			expect(screen.getByLabelText(CURRENT_WEEK)).toBeOnTheScreen();
			expect(screen.getByRole("button", { name: TODAY_LABEL })).toBeSelected();
			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByText(summary(3))).toBeOnTheScreen();
			// A semana de hoje já estava em cache: só a seguinte foi pedida.
			expect(lessonRequests()).toHaveLength(2);
		});

		it("names the month of the first day of the week shown", async () => {
			await openLoadedSchedule();

			// De 28 de setembro a 4 de outubro: o mês é o da segunda-feira.
			await goToNextWeek(2);
			expect(
				screen.getByLabelText("Semana de 28 de setembro a 4 de outubro"),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: "Setembro 2026" }),
			).toBeOnTheScreen();

			await goToNextWeek();
			expect(
				screen.getByRole("header", { name: "Outubro 2026" }),
			).toBeOnTheScreen();
		});

		it("gives the arrows a name and a touch area of at least 44pt", async () => {
			await openLoadedSchedule();

			for (const label of [PREVIOUS_WEEK_LABEL, NEXT_WEEK_LABEL]) {
				const classes = String(button(label).props.className).split(" ");
				expect(classes).toEqual(
					expect.arrayContaining(["min-h-touch", "min-w-touch"]),
				);
			}
		});
	});

	describe("empty", () => {
		it("says there is no lesson today nor in the rest of the week", async () => {
			serveLessons(api, []);
			await openLoadedSchedule();

			expect(screen.getByText(summary(0))).toBeOnTheScreen();
			expect(screen.getByText(NOTHING_TODAY)).toBeOnTheScreen();
			expect(screen.getByText(NO_OTHER_LESSONS_THIS_WEEK)).toBeOnTheScreen();
			expect(cardLabels()).toEqual([]);
		});

		it("says the other week has nothing else when its only lessons are on the selected day", async () => {
			serveLessons(api, [...DEFAULT_LESSONS, NEXT_MONDAY_CHEMISTRY]);
			await openLoadedSchedule();

			await goToNextWeek();

			expect(await screen.findByText(summary(1))).toBeOnTheScreen();
			expect(cardOf(NEXT_MONDAY_CHEMISTRY)).toBeOnTheScreen();
			expect(screen.getByText(NO_OTHER_LESSONS_THIS_WEEK)).toBeOnTheScreen();
		});

		it("says only today is empty when the rest of the week has lessons", async () => {
			serveLessons(api, [SOCIOLOGY]);
			await openLoadedSchedule();

			expect(screen.getByText(NOTHING_TODAY)).toBeOnTheScreen();
			expect(screen.queryByText(NO_OTHER_LESSONS_THIS_WEEK)).toBeNull();
			expect(cardLabels()).toHaveLength(1);
		});

		it("says the other week has no lesson at all", async () => {
			await openLoadedSchedule();

			await goToNextWeek();

			expect(await screen.findByText(summary(0))).toBeOnTheScreen();
			expect(screen.getByText(NO_LESSONS_THIS_WEEK)).toBeOnTheScreen();
			expect(screen.getByText(NOTHING_ON_SELECTED_DAY)).toBeOnTheScreen();
			expect(screen.queryByText(NOTHING_TODAY)).toBeNull();
		});

		it("has nothing ahead on a Sunday, even with lessons earlier in the week", async () => {
			freezeDateAt(new Date(2026, 8, 20, 10, 0));
			await openLoadedSchedule();

			expect(screen.getByLabelText(CURRENT_WEEK)).toBeOnTheScreen();
			expect(
				screen.getByRole("button", { name: "Hoje, Domingo, 20 de setembro" }),
			).toBeSelected();
			expect(screen.getByText(NOTHING_TODAY)).toBeOnTheScreen();
			expect(screen.getByText(NO_OTHER_LESSONS_THIS_WEEK)).toBeOnTheScreen();
			expect(screen.getByText(summary(3))).toBeOnTheScreen();
		});
	});

	describe("error", () => {
		it("shows the backend message and loads the schedule when the retry works", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openSchedule();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			serveLessons(api, DEFAULT_LESSONS);

			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByText(summary(3))).toBeOnTheScreen();
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});

		it("shows the error when the lesson plans cannot be loaded", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openSchedule();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso aos planos.",
			);
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () => ({
				status: 403,
				body: "nope",
			}));
			await openSchedule();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/403|UNEXPECTED_RESPONSE|FORBIDDEN/);
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openSchedule();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(lessonRequests()).toHaveLength(0);
		});

		it("opens the cached week with the notice that it may be outdated", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedSchedule();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(summary(3))).toBeOnTheScreen();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
			expect(cardOf(SOCIOLOGY)).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: READING_LABEL }),
			).toBeOnTheScreen();
			expect(lessonRequests()).toHaveLength(0);
			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(0);
			expect(activityRequests()).toHaveLength(0);
		});

		it("moves to a week already in cache", async () => {
			cacheLessonsAndPlans(new Map([[1, [NEXT_WEEK_GEOGRAPHY]]]));
			onlineManager.setOnline(false);
			await openLoadedSchedule();

			await goToNextWeek();

			expect(screen.getByLabelText(NEXT_WEEK)).toBeOnTheScreen();
			expect(cardOf(NEXT_WEEK_GEOGRAPHY)).toBeOnTheScreen();
			expect(screen.queryByRole("link", { name: /^Filosofia,/ })).toBeNull();
			expect(lessonRequests()).toHaveLength(0);
		});

		it("says there is no connection for a week that is not in cache, instead of showing the previous one", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedSchedule();

			await fireEvent.press(button(NEXT_WEEK_LABEL));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(screen.queryByTestId(LIST_TEST_ID)).toBeNull();
			expect(lessonRequests()).toHaveLength(0);
		});

		it("does not start a refresh that could never finish", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedSchedule();

			await fireEvent(list(), "refresh");

			expect(list()).toHaveProp("refreshing", false);
			expect(lessonRequests()).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again for lessons, activities and plans and shows what changed", async () => {
			await openLoadedSchedule();
			serveLessons(api, [{ ...HISTORY, lesson_plan: VARGAS_ERA.id }]);
			serveActivities(api, [READING]);

			await fireEvent(list(), "refresh");

			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: READING_LABEL }),
			).toBeOnTheScreen();
			expect(cardLabels()).toHaveLength(2);
			expect(lessonRequests()).toHaveLength(2);
			expect(activityRequests()).toHaveLength(2);
			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(2);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});

		it("asks again only for the week shown when another week is shown", async () => {
			serveLessons(api, [...DEFAULT_LESSONS, NEXT_WEEK_GEOGRAPHY]);
			await openLoadedSchedule();
			await goToNextWeek();
			expect(await screen.findByText(summary(1))).toBeOnTheScreen();
			serveLessons(api, [HISTORY]);

			await fireEvent(list(), "refresh");

			expect(await screen.findByText(summary(0))).toBeOnTheScreen();
			expect(cardLabels()).toEqual([]);
			expect(requestedLessonWindows(api)).toEqual([
				weekWindow(),
				weekWindow(1),
				weekWindow(1),
			]);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});

		it("asks again for the lesson linked to an activity of the selected day", async () => {
			serveLessons(api, [NEXT_WEEK_GEOGRAPHY]);
			api.on("GET", lessonPath(LAST_FRIDAY_PHYSICS.id), () => ({
				status: 200,
				body: LAST_FRIDAY_PHYSICS,
			}));
			serveActivities(api, [NEXT_WEEK_ESSAY]);
			await openLoadedSchedule();
			await goToNextWeek();
			await selectDay("Quarta-feira, 23 de setembro");
			await screen.findByRole("link", { name: /^Redação, Física/ });

			await fireEvent(list(), "refresh");

			await waitFor(() =>
				expect(
					api.requestsTo("GET", lessonPath(LAST_FRIDAY_PHYSICS.id)),
				).toHaveLength(2),
			);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("navigation", () => {
		it("keeps the Agenda tab selected", async () => {
			await openLoadedSchedule();

			expect(selectedTabLabels()).toEqual(["Agenda"]);
		});

		it("opens Minhas Aulas on today from Ver detalhes", async () => {
			const { router } = await openLoadedSchedule();

			await fireEvent.press(button("Ver detalhes"));

			expect(router.getPathname()).toBe("/lesson-plans/lessons");
			expect(
				await screen.findByRole("header", { name: "Minhas aulas hoje" }),
			).toBeOnTheScreen();
		});

		it("opens the data of the pressed lesson, without asking for it again", async () => {
			const { router } = await openLoadedSchedule();

			await fireEvent.press(cardOf(SOCIOLOGY));

			expect(router.getPathname()).toBe(
				`/lesson-plans/lessons/${SOCIOLOGY.id}`,
			);
			expect(
				await screen.findByRole("header", { name: "Dados da Aula" }),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPath(SOCIOLOGY.id))).toHaveLength(0);
		});

		it("goes back from the opened lesson to Planos de Aula, where the lesson lives", async () => {
			const { router } = await openLoadedSchedule();
			await fireEvent.press(cardOf(SOCIOLOGY));
			await screen.findByRole("header", { name: "Dados da Aula" });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				await screen.findByRole("header", { name: "Planos de Aula" }),
			).toBeOnTheScreen();
		});

		it("goes back to Início from the back arrow", async () => {
			const { router } = await openLoadedSchedule();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/");
		});
	});
});
