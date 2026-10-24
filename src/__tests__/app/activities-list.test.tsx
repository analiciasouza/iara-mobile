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
	activitiesPage,
	activitiesPagePath,
	activityPath,
	EXERCISES,
	filteredActivitiesPagePath,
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
	dayWindow,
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
const LIST_TEST_ID = "activities-list";
const HEADER_TITLE = "Atividades";
const LIST_TITLE = "Minhas atividades";
const EMPTY_TITLE = "Minhas Atividades";
const NEW_ACTIVITY_LABEL = "Nova atividade";
const REGISTER_LABEL = "Cadastrar Atividades";
const LOADING_LABEL = "Carregando atividades";
const FORBIDDEN_MESSAGE = "Você não tem acesso às atividades.";

const READING_LABEL =
	"Leitura Cap. 4, História – 2º Médio A • Sala 3, Hoje, 10:00, Não concluída";
const EXERCISES_LABEL =
	"Exercícios de ética, Filosofia – 3º Médio B • Sala 14, Hoje, 14:00, Concluída";
const PARENTS_MEETING_LABEL =
	"Reunião de pais, Avulsa, Amanhã, 16:00, Não concluída";

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openActivities() {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: ACTIVITIES_URL });
	await router;
	await screen.findByRole("header", { name: HEADER_TITLE });
	return { router };
}

async function openLoadedActivities() {
	const opened = await openActivities();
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

function itemOf(activity: Activity) {
	return screen.getByRole("link", { name: new RegExp(`^${activity.title},`) });
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

describe("activities list screen", () => {
	let api: FakeApi;

	function activityRequests(page = 1) {
		return api.requestsTo("GET", activitiesPagePath(page));
	}

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		serveActivities(api);
		serveLessons(api);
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
		it("announces the loading until the activities arrive", async () => {
			const listGate = deferred<FakeApiResponse>();
			api.on("GET", activitiesPagePath(), () => listGate.promise);
			await openActivities();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();

			await act(async () =>
				listGate.resolve({ status: 200, body: activitiesPage([READING]) }),
			);

			expect(await screen.findByText(READING.title)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("empty", () => {
		it("shows only the register button and the title of the design", async () => {
			serveActivities(api, []);
			await openLoadedActivities();

			expect(button(REGISTER_LABEL)).toBeEnabled();
			expect(
				screen.getByRole("header", { name: EMPTY_TITLE }),
			).toBeOnTheScreen();
			expect(
				screen.queryByRole("button", { name: NEW_ACTIVITY_LABEL }),
			).toBeNull();
			expect(screen.queryByRole("button", { name: "Todas" })).toBeNull();
			expect(itemLabels()).toEqual([]);
		});

		it("opens the registration from Cadastrar Atividades", async () => {
			serveActivities(api, []);
			const { router } = await openLoadedActivities();

			await fireEvent.press(button(REGISTER_LABEL));

			expect(router.getPathname()).toBe("/lesson-plans/activities/new");
			expect(
				await screen.findByRole("button", { name: "Salvar" }),
			).toBeOnTheScreen();
		});
	});

	describe("with data", () => {
		it("shows the button, the filters with Todas selected, the title and every activity in the order of the API", async () => {
			await openLoadedActivities();

			expect(button(NEW_ACTIVITY_LABEL)).toBeEnabled();
			expect(button("Todas")).toBeSelected();
			expect(button("Com aula")).not.toBeSelected();
			expect(button("Avulsas")).not.toBeSelected();
			expect(
				screen.getByRole("header", { name: LIST_TITLE }),
			).toBeOnTheScreen();
			expect(itemLabels()).toEqual([
				READING_LABEL,
				EXERCISES_LABEL,
				PARENTS_MEETING_LABEL,
			]);
			expect(screen.queryByRole("button", { name: REGISTER_LABEL })).toBeNull();
		});

		it("asks the API for each linked lesson by id, once, and never for a list of lessons", async () => {
			serveActivities(api, [
				READING,
				EXERCISES,
				{ ...PARENTS_MEETING, lesson: HISTORY.id },
			]);
			await openLoadedActivities();

			expect(itemLabels()).toHaveLength(3);
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(1);
			expect(api.requestsTo("GET", lessonPath(PHILOSOPHY.id))).toHaveLength(1);
			expect(lessonListRequests(api)).toHaveLength(0);
		});

		it("takes a linked lesson already in cache from Minhas Aulas without asking for it again", async () => {
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
				HISTORY,
			]);
			await openLoadedActivities();

			expect(itemLabels()).toEqual([
				READING_LABEL,
				EXERCISES_LABEL,
				PARENTS_MEETING_LABEL,
			]);
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(0);
			expect(api.requestsTo("GET", lessonPath(PHILOSOPHY.id))).toHaveLength(0);
		});

		it("holds the list until the linked lessons arrive", async () => {
			const lessonGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPath(HISTORY.id), () => lessonGate.promise);
			await openActivities();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();
			await act(async () => lessonGate.resolve({ status: 200, body: HISTORY }));

			expect(await screen.findByLabelText(READING_LABEL)).toBeOnTheScreen();
		});

		it("gathers the activities of every page", async () => {
			api.on("GET", activitiesPagePath(1), () => ({
				status: 200,
				body: activitiesPage([READING], { nextPage: 2 }),
			}));
			api.on("GET", activitiesPagePath(2), () => ({
				status: 200,
				body: activitiesPage([PARENTS_MEETING]),
			}));
			await openLoadedActivities();

			expect(await screen.findByText(PARENTS_MEETING.title)).toBeOnTheScreen();
			expect(itemLabels()).toHaveLength(2);
		});
	});

	describe("filters", () => {
		function filteredRequests(hasLesson: boolean) {
			return api.requestsTo("GET", filteredActivitiesPagePath(hasLesson));
		}

		it("asks the API for the activities linked to a lesson on Com aula", async () => {
			await openLoadedActivities();

			await fireEvent.press(button("Com aula"));

			expect(button("Com aula")).toBeSelected();
			expect(button("Todas")).not.toBeSelected();
			await waitFor(() =>
				expect(itemLabels()).toEqual([READING_LABEL, EXERCISES_LABEL]),
			);
			expect(filteredRequests(true)).toHaveLength(1);
		});

		it("asks the API for the standalone activities on Avulsas", async () => {
			await openLoadedActivities();

			await fireEvent.press(button("Avulsas"));

			await waitFor(() =>
				expect(itemLabels()).toEqual([PARENTS_MEETING_LABEL]),
			);
			expect(filteredRequests(false)).toHaveLength(1);
		});

		it("goes back to every activity on Todas, without the filter", async () => {
			await openLoadedActivities();
			await fireEvent.press(button("Avulsas"));
			await waitFor(() => expect(itemLabels()).toHaveLength(1));

			await fireEvent.press(button("Todas"));

			await waitFor(() => expect(itemLabels()).toHaveLength(3));
			expect(button("Todas")).toBeSelected();
		});

		it("keeps the previous list on the screen while the filter loads", async () => {
			const standaloneGate = deferred<FakeApiResponse>();
			await openLoadedActivities();
			api.on(
				"GET",
				filteredActivitiesPagePath(false),
				() => standaloneGate.promise,
			);

			await fireEvent.press(button("Avulsas"));

			expect(button("Avulsas")).toBeSelected();
			expect(itemLabels()).toHaveLength(3);
			expect(screen.queryByRole("progressbar")).toBeNull();

			await act(async () =>
				standaloneGate.resolve({
					status: 200,
					body: activitiesPage([PARENTS_MEETING]),
				}),
			);

			await waitFor(() =>
				expect(itemLabels()).toEqual([PARENTS_MEETING_LABEL]),
			);
		});

		it("says when a filter has no activity, keeping the filters on the screen", async () => {
			serveActivities(api, [PARENTS_MEETING]);
			await openLoadedActivities();

			await fireEvent.press(button("Com aula"));

			expect(
				await screen.findByText("Nenhuma atividade vinculada a uma aula."),
			).toBeOnTheScreen();
			expect(button("Avulsas")).toBeOnTheScreen();
			expect(button(NEW_ACTIVITY_LABEL)).toBeOnTheScreen();
			expect(screen.queryByRole("button", { name: REGISTER_LABEL })).toBeNull();
		});

		it("says when there is no standalone activity", async () => {
			serveActivities(api, [READING]);
			await openLoadedActivities();

			await fireEvent.press(button("Avulsas"));

			expect(
				await screen.findByText("Nenhuma atividade avulsa."),
			).toBeOnTheScreen();
		});

		it("keeps the filters above the error of a filter that could not be loaded", async () => {
			api.on("GET", filteredActivitiesPagePath(true), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openLoadedActivities();

			await fireEvent.press(button("Com aula"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(button("Com aula")).toBeSelected();
			expect(button("Tentar novamente")).toBeOnTheScreen();

			await fireEvent.press(button("Todas"));

			await waitFor(() => expect(itemLabels()).toHaveLength(3));
		});

		it("pulls to refresh the list of the chosen filter", async () => {
			await openLoadedActivities();
			await fireEvent.press(button("Avulsas"));
			await waitFor(() => expect(itemLabels()).toHaveLength(1));

			await act(async () => {
				await fireEvent(list(), "refresh");
			});

			await waitFor(() => expect(filteredRequests(false)).toHaveLength(2));
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("error", () => {
		it("shows the backend message and loads the activities when the retry works", async () => {
			api.on("GET", activitiesPagePath(), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openActivities();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			serveActivities(api);

			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByText(READING.title)).toBeOnTheScreen();
		});

		it("shows the error when a linked lesson cannot be loaded", async () => {
			api.on("GET", lessonPath(HISTORY.id), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às aulas."),
			);
			await openActivities();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Você não tem acesso às aulas.",
			);
			expect(screen.queryByText(READING.title)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.on("GET", activitiesPagePath(), () => ({
				status: 500,
				body: "boom",
			}));
			await openActivities();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/500|UNEXPECTED_RESPONSE|INTERNAL/);
		});
	});

	describe("offline", () => {
		function cacheActivitiesAndLessons() {
			queryClient.setQueryData(queryKeys.activitiesList("all"), [
				READING,
				PARENTS_MEETING,
			]);
			queryClient.setQueryData(queryKeys.lesson(HISTORY.id), HISTORY);
		}

		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openActivities();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(activityRequests()).toHaveLength(0);
		});

		it("shows the cached activities with the notice that they may be outdated", async () => {
			cacheActivitiesAndLessons();
			onlineManager.setOnline(false);
			await openLoadedActivities();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(itemLabels()).toEqual([READING_LABEL, PARENTS_MEETING_LABEL]);
			expect(activityRequests()).toHaveLength(0);
		});

		it("shows the cached list of a filter", async () => {
			cacheActivitiesAndLessons();
			queryClient.setQueryData(queryKeys.activitiesList("standalone"), [
				PARENTS_MEETING,
			]);
			onlineManager.setOnline(false);
			await openLoadedActivities();

			await fireEvent.press(button("Avulsas"));

			expect(itemLabels()).toEqual([PARENTS_MEETING_LABEL]);
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		});

		it("says there is no connection for a filter not cached, never showing another filter as it", async () => {
			cacheActivitiesAndLessons();
			onlineManager.setOnline(false);
			await openLoadedActivities();

			await fireEvent.press(button("Com aula"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(itemLabels()).toEqual([]);
			expect(button("Com aula")).toBeSelected();

			await fireEvent.press(button("Todas"));

			expect(itemLabels()).toEqual([READING_LABEL, PARENTS_MEETING_LABEL]);
			expect(activityRequests()).toHaveLength(0);
		});

		it("does not start a refresh that could never finish", async () => {
			cacheActivitiesAndLessons();
			onlineManager.setOnline(false);
			await openLoadedActivities();

			await fireEvent(list(), "refresh");

			expect(list()).toHaveProp("refreshing", false);
			expect(activityRequests()).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again for activities and lessons and shows what changed", async () => {
			await openLoadedActivities();
			serveActivities(api, [{ ...PARENTS_MEETING, is_done: true }]);
			serveLessons(api, [HISTORY]);

			await fireEvent(list(), "refresh");

			await waitFor(() =>
				expect(itemLabels()).toEqual([
					"Reunião de pais, Avulsa, Amanhã, 16:00, Concluída",
				]),
			);
			expect(activityRequests()).toHaveLength(2);
			expect(api.requestsTo("GET", lessonPath(HISTORY.id))).toHaveLength(2);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("navigation", () => {
		it("keeps the Planos de Aula tab selected", async () => {
			await openLoadedActivities();

			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
		});

		it("opens the registration from Nova atividade", async () => {
			const { router } = await openLoadedActivities();

			await fireEvent.press(button(NEW_ACTIVITY_LABEL));

			expect(router.getPathname()).toBe("/lesson-plans/activities/new");
		});

		it("opens the detail of the pressed activity, without asking for it again", async () => {
			const { router } = await openLoadedActivities();

			await fireEvent.press(itemOf(EXERCISES));

			expect(router.getPathname()).toBe(
				`/lesson-plans/activities/${EXERCISES.id}`,
			);
			expect(
				await screen.findByRole("header", { name: EXERCISES.title }),
			).toBeOnTheScreen();
			expect(api.requestsTo("GET", activityPath(EXERCISES.id))).toHaveLength(0);
		});

		it("goes back to Planos de Aula from the back arrow", async () => {
			const { router } = await openLoadedActivities();

			await fireEvent.press(button("Voltar"));

			await waitFor(() => expect(router.getPathname()).toBe("/lesson-plans"));
		});
	});
});
