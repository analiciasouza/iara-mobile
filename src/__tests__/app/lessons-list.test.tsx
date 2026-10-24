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
	instantAt,
	LESSONS_PATH,
	lessonListRequests,
	lessonPath,
	lessonsPage,
	lessonsPagePath,
	localDay,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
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
const LIST_TEST_ID = "lessons-list";
const SCREEN_TITLE = "Minhas Aulas";
const TODAY_TITLE = "Minhas aulas hoje";
const SELECTOR_LABEL = "Data das aulas";
const NEW_LESSON_LABEL = "Nova aula";
const LOADING_LABEL = "Carregando aulas";
const NO_LESSONS_TODAY_MESSAGE =
	"Você não tem aulas hoje. Toque em “+” para criar uma aula.";
const FORBIDDEN_MESSAGE = "Você não tem acesso às aulas.";

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openLessons() {
	const router = renderRouter(APP_DIRECTORY, {
		initialUrl: "/lesson-plans/lessons",
	});
	await router;
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

async function openLoadedLessons() {
	const opened = await openLessons();
	await screen.findByTestId(LIST_TEST_ID);
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function selector() {
	return screen.getByRole("button", {
		name: SELECTOR_LABEL,
		includeHiddenElements: true,
	});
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

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

async function selectDay(daysFromToday: number) {
	await fireEvent.press(selector());
	await pickInNativePicker(localDay(daysFromToday));
}

describe("lessons list screen", () => {
	let api: FakeApi;

	function lessonRequests() {
		return lessonListRequests(api);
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

	describe("loading", () => {
		it("announces the loading under the title and the + button until the lessons arrive", async () => {
			const listGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(dayWindow()), () => listGate.promise);
			await openLessons();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(button(NEW_LESSON_LABEL)).toBeOnTheScreen();

			await act(async () =>
				listGate.resolve({ status: 200, body: lessonsPage([PHILOSOPHY]) }),
			);

			expect(await screen.findByText("Filosofia")).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("starts on today, with the date in full in the header selector", async () => {
			await openLoadedLessons();

			expect(selector()).toHaveAccessibilityValue({
				text: "14 de setembro de 2026",
			});
			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
		});

		it("shows only the lessons of today, the earliest first", async () => {
			await openLoadedLessons();

			expect(cardLabels()).toEqual([
				`Filosofia, 3º Médio B • Sala 14, ${ETHICS.title}, Hoje, 14 de setembro, 07:30 - 09:10`,
				"História, 2º Médio A • Sala 3, Hoje, 14 de setembro, 10:00 - 10:50",
				"Biologia, 1º Médio C • Laboratório, Cancelada, Hoje, 14 de setembro, 13:00 - 13:50",
			]);
		});

		it("shows the title of the linked lesson plan as the topic chip", async () => {
			await openLoadedLessons();

			expect(screen.getByText(ETHICS.title)).toBeOnTheScreen();
		});

		it("has no chip for a lesson whose plan is not among the loaded plans", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			await openLoadedLessons();

			expect(screen.queryByText(ETHICS.title)).toBeNull();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
		});

		it("keeps a canceled lesson on the list, marked in text", async () => {
			await openLoadedLessons();

			expect(cardOf(CANCELED_BIOLOGY)).toBeOnTheScreen();
			expect(screen.getAllByText("Cancelada")).toHaveLength(1);
		});

		it("asks for every page of the lessons of today and of the plans", async () => {
			api.on("GET", lessonsPagePath(dayWindow(), 1), () => ({
				status: 200,
				body: lessonsPage([PHILOSOPHY], { nextPage: 2 }),
			}));
			api.on("GET", lessonsPagePath(dayWindow(), 2), () => ({
				status: 200,
				body: lessonsPage([HISTORY]),
			}));
			api.on("GET", lessonPlansPagePath(1), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR], { count: 2, nextPage: 2 }),
			}));
			api.on("GET", lessonPlansPagePath(2), () => ({
				status: 200,
				body: lessonPlansPage([ETHICS], { count: 2 }),
			}));
			await openLoadedLessons();

			expect(await screen.findByText("História")).toBeOnTheScreen();
			expect(screen.getByText(ETHICS.title)).toBeOnTheScreen();
			expect(lessonRequests().map(({ path }) => path.split("&")[0])).toEqual([
				`${LESSONS_PATH}?page=1`,
				`${LESSONS_PATH}?page=2`,
			]);
			expect(requestedLessonWindows(api)).toEqual([dayWindow(), dayWindow()]);
		});
	});

	describe("date selector", () => {
		it("asks the API for the picked day and shows its lessons, with the day in the title", async () => {
			await openLoadedLessons();

			await selectDay(1);

			expect(selector()).toHaveAccessibilityValue({
				text: "15 de setembro de 2026",
			});
			expect(
				screen.getByRole("header", { name: "Minhas aulas em 15 de setembro" }),
			).toBeOnTheScreen();
			await waitFor(() =>
				expect(cardLabels()).toEqual([
					`Sociologia, 3º Médio B • Sala 14, ${COLD_WAR.title}, Amanhã, 15 de setembro, 07:30 - 09:10`,
				]),
			);
			expect(requestedLessonWindows(api)).toEqual([dayWindow(), dayWindow(1)]);
		});

		it("keeps the lessons of the previous day on screen while the picked day is on the way", async () => {
			const tomorrowGate = deferred<FakeApiResponse>();
			api.on("GET", lessonsPagePath(dayWindow(1)), () => tomorrowGate.promise);
			await openLoadedLessons();

			await selectDay(1);

			expect(selector()).toHaveAccessibilityValue({
				text: "15 de setembro de 2026",
			});
			expect(screen.queryByRole("progressbar")).toBeNull();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
			await act(async () =>
				tomorrowGate.resolve({ status: 200, body: lessonsPage([SOCIOLOGY]) }),
			);
			expect(await screen.findByText("Sociologia")).toBeOnTheScreen();
			expect(screen.queryByText("Filosofia")).toBeNull();
		});

		it("names the weekday on the cards of the other days", async () => {
			serveLessons(api, [
				{
					...HISTORY,
					starts_at: instantAt(7, 10, 0),
					ends_at: instantAt(7, 10, 50),
				},
			]);
			await openLoadedLessons();

			await selectDay(7);

			expect(
				screen.getByRole("header", { name: "Minhas aulas em 21 de setembro" }),
			).toBeOnTheScreen();
			await waitFor(() =>
				expect(cardLabels()).toEqual([
					"História, 2º Médio A • Sala 3, Segunda-feira, 21 de setembro, 10:00 - 10:50",
				]),
			);
		});

		it("says hoje again when today is picked back, from the cache of today", async () => {
			await openLoadedLessons();
			await selectDay(1);
			expect(await screen.findByText("Sociologia")).toBeOnTheScreen();

			await selectDay(0);

			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
			expect(cardLabels()).toHaveLength(3);
			expect(lessonRequests()).toHaveLength(2);
		});

		it("keeps the day when the picker is cancelled", async () => {
			await openLoadedLessons();
			await fireEvent.press(selector());

			await fireEvent.press(button("Cancelar"));

			expect(
				screen.getByRole("header", { name: TODAY_TITLE }),
			).toBeOnTheScreen();
		});

		it("splits the lessons around midnight by the local day", async () => {
			const lateTonight: Lesson = {
				...HISTORY,
				id: "ee000000-0000-4000-8000-0000000000a1",
				subject: "Astronomia",
				starts_at: instantAt(0, 23, 30),
				ends_at: instantAt(1, 0, 20),
			};
			const firstMinuteOfTomorrow: Lesson = {
				...HISTORY,
				id: "ee000000-0000-4000-8000-0000000000a2",
				subject: "Geografia",
				starts_at: instantAt(1, 0, 0),
				ends_at: instantAt(1, 0, 50),
			};
			serveLessons(api, [firstMinuteOfTomorrow, lateTonight]);
			await openLoadedLessons();

			expect(cardLabels()).toEqual([
				"Astronomia, 2º Médio A • Sala 3, Hoje, 14 de setembro, 23:30 - 00:20",
			]);

			await selectDay(1);

			await waitFor(() =>
				expect(cardLabels()).toEqual([
					"Geografia, 2º Médio A • Sala 3, Amanhã, 15 de setembro, 00:00 - 00:50",
				]),
			);
		});
	});

	describe("empty", () => {
		it("says there is no lesson today and how to create one", async () => {
			serveLessons(api, []);
			await openLoadedLessons();

			expect(screen.getByText(NO_LESSONS_TODAY_MESSAGE)).toBeOnTheScreen();
			expect(button(NEW_LESSON_LABEL)).toBeOnTheScreen();
			expect(cardLabels()).toEqual([]);
		});

		it("names the day when the picked day has no lesson", async () => {
			await openLoadedLessons();

			await selectDay(-1);

			expect(
				await screen.findByText(
					"Você não tem aulas em 13 de setembro. Toque em “+” para criar uma aula.",
				),
			).toBeOnTheScreen();
		});
	});

	describe("error", () => {
		it("shows the backend message under the title and loads the list when the retry works", async () => {
			api.onAnyQuery("GET", LESSONS_PATH, () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openLessons();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(button(NEW_LESSON_LABEL)).toBeOnTheScreen();
			serveLessons(api);

			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByText("Filosofia")).toBeOnTheScreen();
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});

		it("shows the error when the lesson plans cannot be loaded", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openLessons();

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
			await openLessons();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/403|UNEXPECTED_RESPONSE|FORBIDDEN/);
		});
	});

	describe("offline", () => {
		// O que uma visita anterior, com rede, deixou em cache: hoje e amanhã.
		function cacheLessonsAndPlans() {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
			]);
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow(1)), [
				SOCIOLOGY,
			]);
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR, ETHICS]);
		}

		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openLessons();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(lessonRequests()).toHaveLength(0);
		});

		it("opens the cached lessons with the notice that they may be outdated", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLessons();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(cardOf(PHILOSOPHY)).toBeOnTheScreen();
			expect(lessonRequests()).toHaveLength(0);
		});

		it("opens another day already in cache", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLessons();

			await selectDay(1);

			expect(cardOf(SOCIOLOGY)).toBeOnTheScreen();
			expect(screen.queryByText("Filosofia")).toBeNull();
			expect(lessonRequests()).toHaveLength(0);
		});

		it("says there is no connection for a day that is not in cache", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLessons();

			await selectDay(2);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(lessonRequests()).toHaveLength(0);
		});

		it("does not start a refresh that could never finish", async () => {
			cacheLessonsAndPlans();
			onlineManager.setOnline(false);
			await openLoadedLessons();

			await fireEvent(list(), "refresh");

			expect(list()).toHaveProp("refreshing", false);
			expect(lessonRequests()).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again for lessons and plans and shows what changed", async () => {
			await openLoadedLessons();
			serveLessons(api, [{ ...HISTORY, lesson_plan: VARGAS_ERA.id }]);
			serveLessonPlans(api, [VARGAS_ERA]);

			await fireEvent(list(), "refresh");

			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			expect(cardLabels()).toHaveLength(1);
			expect(lessonRequests()).toHaveLength(2);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("navigation", () => {
		it("keeps the Planos de Aula tab selected", async () => {
			await openLoadedLessons();

			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
		});

		it("opens Nova aula from the + button", async () => {
			const { router } = await openLoadedLessons();

			await fireEvent.press(button(NEW_LESSON_LABEL));

			expect(router.getPathname()).toBe("/lesson-plans/lessons/new");
			expect(
				await screen.findByRole("header", { name: "Nova aula" }),
			).toBeOnTheScreen();
		});

		it("opens the data of the pressed lesson, without asking for it again", async () => {
			const { router } = await openLoadedLessons();

			await fireEvent.press(cardOf(HISTORY));

			expect(router.getPathname()).toBe(`/lesson-plans/lessons/${HISTORY.id}`);
			expect(
				await screen.findByRole("header", { name: "Dados da Aula" }),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(0);
		});

		it("goes back to Planos de Aula from the back arrow", async () => {
			const { router } = await openLoadedLessons();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});
	});
});
