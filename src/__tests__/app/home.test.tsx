import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
	within,
} from "expo-router/testing-library";

import type { LessonPlan } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { AVATAR_TEST_ID } from "@/components/ui/avatar";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import { useNotifications } from "@/mocks/notifications";
import {
	activitiesPage,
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
	lessonListRequests,
	PHILOSOPHY,
	requestedLessonWindows,
	SOCIOLOGY,
	serveLessons,
} from "@/test-support/lesson-fixtures";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";
import {
	BALANCE,
	BODY_AND_MIND,
	BREATHE,
	MENTAL_HEALTH,
	pagePath,
	SLEEP_WELL,
	serveWellbeing,
} from "@/test-support/wellbeing-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana.souza@escola.br",
	name: "Ana Lúcia Souza",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const GREETING = "Olá, Ana!";
const HOME_GREETING = /^Olá/;
const COUNTERS_LOADING_LABEL = "Carregando atividade do dia";
const RECENT_LOADING_LABEL = "Carregando planos recentes";
const WELLBEING_LOADING_LABEL = "Carregando conteúdos de bem-estar";
const NO_PLANS_MESSAGE =
	"Você ainda não tem planos de aula. Toque em “Criar Plano com IARA” para começar.";
const NO_MODULES_MESSAGE =
	"Nenhum conteúdo de bem-estar disponível no momento.";
const RETRY_LABEL = "Tentar novamente";

/** Plano criado hoje, às 8h: o único que conta em "Planos" com os planos padrão. */
const CREATED_TODAY: LessonPlan = {
	...BRAZIL_EMPIRE,
	created_at: instantAt(0, 8),
};

const DEFAULT_PLANS = [CREATED_TODAY, COLD_WAR, ETHICS, VARGAS_ERA];
const DEFAULT_LESSONS = [PHILOSOPHY, SOCIOLOGY, HISTORY, CANCELED_BIOLOGY];
const DEFAULT_ACTIVITIES = [READING, EXERCISES, PARENTS_MEETING];

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openHome() {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: "/" });
	await router;
	await screen.findByRole("header", { name: HOME_GREETING });
	return { router };
}

async function openLoadedHome() {
	const opened = await openHome();
	await screen.findByLabelText("2 Aulas");
	await screen.findByRole("link", { name: /^Leia Mais: Respire$/ });
	return opened;
}

function recentPlanLinks() {
	return screen
		.queryAllByRole("link", { name: / • / })
		.map((link) => String(link.props.accessibilityLabel));
}

function retryButtons() {
	return screen.queryAllByRole("button", { name: RETRY_LABEL });
}

describe("home screen", () => {
	let api: FakeApi;

	beforeEach(async () => {
		freezeDateAt();
		api = installFakeApi();
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		serveLessonPlans(api, DEFAULT_PLANS);
		serveLessons(api, DEFAULT_LESSONS);
		serveActivities(api, DEFAULT_ACTIVITIES);
		serveWellbeing(api);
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
		it("greets the user by the first name, without the e-mail", async () => {
			await openHome();

			expect(
				await screen.findByRole("header", { name: GREETING }),
			).toBeOnTheScreen();
			expect(screen.queryByText(TEACHER.email)).toBeNull();
		});

		it("shows the avatar with the initials of the name, since the API has no photo", async () => {
			await openHome();
			await screen.findByRole("header", { name: GREETING });

			expect(
				screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true }),
			).toHaveTextContent("AS");
		});

		it("greets without a name when the user cannot be loaded", async () => {
			api.on("GET", "/auth/me/", () =>
				errorResponse(403, "FORBIDDEN", "Sem acesso."),
			);
			await openLoadedHome();

			expect(screen.getByRole("header", { name: "Olá!" })).toBeOnTheScreen();
		});

		it("opens the example notifications from the bell and closes them", async () => {
			await openLoadedHome();
			const [firstNotification] = useNotifications().data;

			await fireEvent.press(
				screen.getByRole("button", { name: "Notificações" }),
			);

			expect(
				screen.getByRole("header", { name: "Notificações" }),
			).toBeOnTheScreen();
			expect(screen.getByText(firstNotification.title)).toBeOnTheScreen();

			await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));

			expect(screen.queryByText(firstNotification.title)).toBeNull();
		});

		it("does not call the network to show the notifications", async () => {
			await openLoadedHome();
			const requestsBefore = (globalThis.fetch as jest.Mock).mock.calls.length;

			await fireEvent.press(
				screen.getByRole("button", { name: "Notificações" }),
			);

			expect((globalThis.fetch as jest.Mock).mock.calls).toHaveLength(
				requestsBefore,
			);
		});
	});

	describe("Atividade do dia", () => {
		it("counts the plans created today, today's lessons without the canceled one and today's activities", async () => {
			await openLoadedHome();

			expect(
				screen.getByRole("header", { name: "Atividade do dia" }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("1 Planos")).toBeOnTheScreen();
			expect(screen.getByLabelText("2 Aulas")).toBeOnTheScreen();
			expect(screen.getByLabelText("2 Atividades")).toBeOnTheScreen();
		});

		it("asks the API only for the lessons of today", async () => {
			await openLoadedHome();

			expect(requestedLessonWindows(api)).toEqual([dayWindow()]);
		});

		it("shows zero in every counter when there is nothing today", async () => {
			serveLessonPlans(api, [COLD_WAR]);
			serveLessons(api, [SOCIOLOGY]);
			serveActivities(api, [PARENTS_MEETING]);
			await openHome();

			expect(await screen.findByLabelText("0 Planos")).toBeOnTheScreen();
			expect(screen.getByLabelText("0 Aulas")).toBeOnTheScreen();
			expect(screen.getByLabelText("0 Atividades")).toBeOnTheScreen();
		});

		it("announces the loading until every list arrives", async () => {
			const activitiesGate = deferred<FakeApiResponse>();
			api.on("GET", activitiesPagePath(), () => activitiesGate.promise);
			await openHome();

			expect(
				await screen.findByRole("progressbar", {
					name: COUNTERS_LOADING_LABEL,
				}),
			).toBeOnTheScreen();

			await act(async () =>
				activitiesGate.resolve({
					status: 200,
					body: activitiesPage(DEFAULT_ACTIVITIES),
				}),
			);

			expect(await screen.findByLabelText("2 Atividades")).toBeOnTheScreen();
			expect(
				screen.queryByRole("progressbar", { name: COUNTERS_LOADING_LABEL }),
			).toBeNull();
		});

		it("shows the error with a way to try again, and the counters after it", async () => {
			api.on("GET", activitiesPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso às atividades."),
			);
			await openHome();

			expect(
				await screen.findByText("Você não tem acesso às atividades."),
			).toBeOnTheScreen();
			expect(screen.queryByLabelText(/ Aulas$/)).toBeNull();

			serveActivities(api, DEFAULT_ACTIVITIES);
			await fireEvent.press(screen.getByRole("button", { name: RETRY_LABEL }));

			expect(await screen.findByLabelText("2 Atividades")).toBeOnTheScreen();
		});
	});

	describe("Criar Plano com IARA", () => {
		it("opens the creation of a lesson plan", async () => {
			const { router } = await openLoadedHome();

			await fireEvent.press(
				screen.getByRole("button", { name: "Criar Plano com IARA" }),
			);

			expect(router.getPathname()).toBe("/lesson-plans/new");
		});
	});

	describe("Planos recentes", () => {
		it("shows the first three plans of the first page, in the order of the API", async () => {
			await openLoadedHome();

			expect(
				screen.getByRole("header", { name: "Planos recentes" }),
			).toBeOnTheScreen();
			expect(recentPlanLinks()).toEqual([
				`${CREATED_TODAY.title}, ${CREATED_TODAY.subject} • ${CREATED_TODAY.grade}`,
				`${COLD_WAR.title}, ${COLD_WAR.subject} • ${COLD_WAR.grade}`,
				`${ETHICS.title}, ${ETHICS.subject} • ${ETHICS.grade}`,
			]);
		});

		it("opens the plan that was pressed", async () => {
			const { router } = await openLoadedHome();

			await fireEvent.press(
				screen.getByRole("link", { name: new RegExp(`^${COLD_WAR.title},`) }),
			);

			expect(router.getPathname()).toBe(`/lesson-plans/${COLD_WAR.id}`);
		});

		it("says there is no plan yet when the list is empty", async () => {
			serveLessonPlans(api, []);
			await openHome();

			expect(await screen.findByText(NO_PLANS_MESSAGE)).toBeOnTheScreen();
			expect(recentPlanLinks()).toEqual([]);
		});

		it("announces the loading until the plans arrive", async () => {
			const plansGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(), () => plansGate.promise);
			await openHome();

			expect(
				await screen.findByRole("progressbar", { name: RECENT_LOADING_LABEL }),
			).toBeOnTheScreen();

			await act(async () =>
				plansGate.resolve({
					status: 200,
					body: lessonPlansPage(DEFAULT_PLANS),
				}),
			);

			await waitFor(() => expect(recentPlanLinks()).toHaveLength(3));
			expect(
				screen.queryByRole("progressbar", { name: RECENT_LOADING_LABEL }),
			).toBeNull();
		});

		it("shows the error with a way to try again when the plans fail", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openHome();

			// A mesma lista alimenta "Planos" e "Planos recentes": os dois blocos mostram o erro.
			expect(
				await screen.findAllByText("Você não tem acesso aos planos."),
			).toHaveLength(2);

			serveLessonPlans(api, DEFAULT_PLANS);
			for (const retryButton of retryButtons()) {
				await fireEvent.press(retryButton);
			}

			await waitFor(() => expect(recentPlanLinks()).toHaveLength(3));
			expect(screen.getByLabelText("1 Planos")).toBeOnTheScreen();
		});
	});

	describe("Cuide-se", () => {
		it("shows the wellbeing modules as cards, with the active category", async () => {
			await openLoadedHome();

			const carousel = screen.getByTestId("home-wellbeing-carousel");

			expect(
				screen.getByRole("header", { name: "Cuide-se" }),
			).toBeOnTheScreen();
			for (const module of [BREATHE, BODY_AND_MIND, SLEEP_WELL]) {
				expect(within(carousel).getByText(module.title)).toBeOnTheScreen();
			}
			expect(
				within(carousel).getAllByText(MENTAL_HEALTH.name).length,
			).toBeGreaterThan(0);
		});

		it("leaves out the category chip of a module whose category is not active", async () => {
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, { ...BALANCE, is_active: false }],
				modules: [BODY_AND_MIND],
			});
			await openHome();

			const carousel = await screen.findByTestId("home-wellbeing-carousel");

			expect(within(carousel).getByText(BODY_AND_MIND.title)).toBeOnTheScreen();
			expect(within(carousel).queryByText(BALANCE.name)).toBeNull();
		});

		it("opens the module whose Leia Mais was pressed", async () => {
			const { router } = await openLoadedHome();

			await fireEvent.press(
				screen.getByRole("link", { name: "Leia Mais: Corpo e mente" }),
			);

			expect(router.getPathname()).toBe(`/wellbeing/${BODY_AND_MIND.id}`);
		});

		it("says there is no content when there is no module", async () => {
			serveWellbeing(api, { modules: [] });
			await openHome();

			expect(await screen.findByText(NO_MODULES_MESSAGE)).toBeOnTheScreen();
			expect(screen.queryByTestId("home-wellbeing-carousel")).toBeNull();
		});

		it("announces the loading until the modules arrive", async () => {
			const modulesGate = deferred<FakeApiResponse>();
			api.on("GET", pagePath("modules"), () => modulesGate.promise);
			await openHome();

			expect(
				await screen.findByRole("progressbar", {
					name: WELLBEING_LOADING_LABEL,
				}),
			).toBeOnTheScreen();

			await act(async () =>
				modulesGate.resolve({
					status: 200,
					body: { count: 1, next: null, results: [BREATHE] },
				}),
			);

			expect(
				await screen.findByRole("link", { name: "Leia Mais: Respire" }),
			).toBeOnTheScreen();
		});

		it("shows the error with a way to try again when the modules fail", async () => {
			api.on("GET", pagePath("modules"), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso ao bem-estar."),
			);
			await openHome();

			expect(
				await screen.findByText("Você não tem acesso ao bem-estar."),
			).toBeOnTheScreen();

			serveWellbeing(api);
			await fireEvent.press(screen.getByRole("button", { name: RETRY_LABEL }));

			expect(
				await screen.findByRole("link", { name: "Leia Mais: Respire" }),
			).toBeOnTheScreen();
		});
	});

	describe("without connection", () => {
		function cacheEverything() {
			queryClient.setQueryData(queryKeys.me, TEACHER);
			queryClient.setQueryData(queryKeys.lessonPlansAll, DEFAULT_PLANS);
			queryClient.setQueryData(queryKeys.lessonPlansList, {
				pages: [lessonPlansPage(DEFAULT_PLANS)],
				pageParams: [1],
			});
			queryClient.setQueryData(queryKeys.lessonsInWindow(dayWindow()), [
				PHILOSOPHY,
				HISTORY,
				CANCELED_BIOLOGY,
			]);
			queryClient.setQueryData(
				queryKeys.activitiesList("all"),
				DEFAULT_ACTIVITIES,
			);
			queryClient.setQueryData(queryKeys.wellbeingCategories, [MENTAL_HEALTH]);
			queryClient.setQueryData(queryKeys.wellbeingModules, [BREATHE]);
		}

		it("shows what is in the cache, with a single warning above every block", async () => {
			cacheEverything();
			await act(async () => onlineManager.setOnline(false));
			await openHome();

			expect(
				await screen.findByRole("header", { name: GREETING }),
			).toBeOnTheScreen();
			expect(screen.getAllByLabelText(OFFLINE_NOTICE_MESSAGE)).toHaveLength(1);
			expect(screen.getByLabelText("2 Aulas")).toBeOnTheScreen();
			expect(recentPlanLinks()).toHaveLength(3);
			expect(
				screen.getByRole("link", { name: "Leia Mais: Respire" }),
			).toBeOnTheScreen();
		});

		it("shows the connection message in every block that has nothing in the cache", async () => {
			await act(async () => onlineManager.setOnline(false));
			await openHome();

			expect(await screen.findAllByText(OFFLINE_MESSAGE)).toHaveLength(3);
			expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();
			expect(lessonListRequests(api)).toHaveLength(0);
		});
	});
});
