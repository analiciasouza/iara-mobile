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
import type { AppNotification } from "@/api/notifications";
import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { AVATAR_TEST_ID } from "@/components/ui/avatar";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
	queryParamsOf,
} from "@/test-support/fake-api";
import {
	dayWindow,
	freezeDateAt,
	instantAt,
} from "@/test-support/lesson-fixtures";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	ETHICS,
	lessonPlanPath,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";
import {
	BALANCE,
	BODY_AND_MIND,
	BREATHE,
	COVER_IMAGE,
	MENTAL_HEALTH,
	MINDFUL_BREAK,
	MODULE_COVER_URL,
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
	photo: null,
};
const PHOTO_URL = "http://192.168.0.10:8000/media/users/ana.jpg";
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
const NOTIFICATIONS_LOADING_LABEL = "Carregando notificações";
const NO_NOTIFICATIONS_MESSAGE = "Nenhuma notificação no momento.";
const SUMMARY_PATH = "/reports/daily-summary/";
const LESSON_PLANS_PATH = "/lesson-plans/";
const LESSON_PLANS_TITLE = "Planos de Aula";
const PLAN_ANSWERS = {
	Disciplina: "Biologia",
	"Turma & ano": "2º ano Ensino Médio",
	"Qual título da aula?": "A Célula Viva e suas Organelas",
	"Qual conceito / objeto do conhecimento da aula?": "Organelas celulares",
};
// O plano que o backend aceita, em `PENDING`, com os padrões dos campos que o app não envia.
const CREATED_PLAN: LessonPlan = {
	...BRAZIL_EMPIRE,
	id: "dd000000-0000-4000-8000-0000000000aa",
	subject: PLAN_ANSWERS.Disciplina,
	grade: PLAN_ANSWERS["Turma & ano"],
	title: PLAN_ANSWERS["Qual título da aula?"],
	topic: PLAN_ANSWERS["Qual conceito / objeto do conhecimento da aula?"],
};
const NOTIFICATIONS_PATH = "/notifications/";

const CREATED_TODAY: LessonPlan = {
	...BRAZIL_EMPIRE,
	created_at: instantAt(0, 8),
};

const DEFAULT_PLANS = [CREATED_TODAY, COLD_WAR, ETHICS, VARGAS_ERA];
const DEFAULT_SUMMARY = { lesson_plans: 1, lessons: 2, activities: 3 };

const PLAN_READY: AppNotification = {
	id: "c1000000-0000-4000-8000-000000000001",
	kind: "LESSON_PLAN_COMPLETED",
	title: "Plano de aula pronto",
	message: "O plano Revolução Industrial está pronto.",
	created_at: instantAt(0, 9, 15),
};
const REMINDER: AppNotification = {
	id: "c1000000-0000-4000-8000-000000000002",
	kind: "ACTIVITY_REMINDER",
	title: "Lembrete de atividade",
	message: "Leitura do capítulo 3 começa em breve.",
	created_at: instantAt(-1, 18),
};

function notificationsPage(
	results: AppNotification[],
	next: string | null = null,
): FakeApiResponse {
	return { status: 200, body: { count: 2, next, previous: null, results } };
}

function serveDailySummary(api: FakeApi, summary = DEFAULT_SUMMARY) {
	api.onAnyQuery("GET", SUMMARY_PATH, () => ({ status: 200, body: summary }));
}

function serveNotifications(api: FakeApi, results = [PLAN_READY, REMINDER]) {
	api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
		notificationsPage(results),
	);
}

function notificationRequests(api: FakeApi) {
	return api.requestsToAnyQuery("GET", NOTIFICATIONS_PATH);
}

async function openNotifications() {
	await fireEvent.press(screen.getByRole("button", { name: "Notificações" }));
}

async function openHome() {
	const router = await renderRouter(APP_DIRECTORY, { initialUrl: "/" });
	await screen.findByRole("header", { name: HOME_GREETING });
	return { router };
}

async function openLoadedHome() {
	const opened = await openHome();
	await screen.findByLabelText("2 Aulas");
	await screen.findByRole("link", { name: wellbeingCardName("Respire") });
	return opened;
}

function wellbeingCardName(title: string) {
	return new RegExp(`^${title}, .*Leia Mais$`);
}

function recentPlanLinks() {
	return screen
		.queryAllByRole("link", { name: / • / })
		.map((link) => String(link.props.accessibilityLabel));
}

async function pressBackArrow() {
	await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));
}

async function pressTab(label: string) {
	await fireEvent.press(screen.getByRole("tab", { name: label }));
}

async function createPlanFromHome() {
	await fireEvent.press(
		screen.getByRole("button", { name: "Criar Plano com IARA" }),
	);
	for (const [label, answer] of Object.entries(PLAN_ANSWERS)) {
		await fireEvent.changeText(screen.getByLabelText(label), answer);
	}
	await fireEvent.press(
		screen.getByRole("button", { name: "Gerar Plano de Aula" }),
	);
	await fireEvent.press(
		await screen.findByRole("button", { name: "Ok, Entendi." }),
	);
	await screen.findByRole("header", { name: CREATED_PLAN.title });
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
		serveDailySummary(api);
		serveNotifications(api);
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

		it("shows the avatar with the initials of the name when the user has no photo", async () => {
			await openHome();
			await screen.findByRole("header", { name: GREETING });

			expect(
				screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true }),
			).toHaveTextContent("AS");
		});

		it("shows the photo of the user in the avatar", async () => {
			api.on("GET", "/auth/me/", () => ({
				status: 200,
				body: { ...TEACHER, photo: PHOTO_URL },
			}));
			await openLoadedHome();

			const avatar = screen.getByTestId(AVATAR_TEST_ID, {
				includeHiddenElements: true,
			});
			expect(
				within(avatar).getByTestId("expo-image", {
					includeHiddenElements: true,
				}),
			).toHaveProp("source", PHOTO_URL);
			expect(avatar).not.toHaveTextContent("AS");
		});

		it("greets without a name when the user cannot be loaded", async () => {
			api.on("GET", "/auth/me/", () =>
				errorResponse(403, "FORBIDDEN", "Sem acesso."),
			);
			await openLoadedHome();

			expect(screen.getByRole("header", { name: "Olá!" })).toBeOnTheScreen();
		});
	});

	describe("notifications", () => {
		it("does not ask the API for the notifications before the bell is pressed", async () => {
			await openLoadedHome();

			expect(notificationRequests(api)).toHaveLength(0);
		});

		it("opens the notifications from the API, newest first, with the time, and closes them", async () => {
			await openLoadedHome();

			await openNotifications();

			expect(
				screen.getByRole("header", { name: "Notificações" }),
			).toBeOnTheScreen();
			expect(await screen.findByText(PLAN_READY.title)).toBeOnTheScreen();
			expect(screen.getByText(PLAN_READY.message)).toBeOnTheScreen();
			expect(screen.getByText("Hoje, 09:15")).toBeOnTheScreen();
			expect(screen.getByText(REMINDER.title)).toBeOnTheScreen();
			expect(screen.getByText("13/09/2026, 18:00")).toBeOnTheScreen();

			await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));

			expect(screen.queryByText(PLAN_READY.title)).toBeNull();
		});

		it("announces the loading until the notifications arrive", async () => {
			const notificationsGate = deferred<FakeApiResponse>();
			api.on(
				"GET",
				`${NOTIFICATIONS_PATH}?page=1`,
				() => notificationsGate.promise,
			);
			await openLoadedHome();

			await openNotifications();

			expect(
				await screen.findByRole("progressbar", {
					name: NOTIFICATIONS_LOADING_LABEL,
				}),
			).toBeOnTheScreen();

			await act(async () =>
				notificationsGate.resolve(notificationsPage([PLAN_READY])),
			);

			expect(await screen.findByText(PLAN_READY.title)).toBeOnTheScreen();
		});

		it("says there is no notification when the list is empty", async () => {
			serveNotifications(api, []);
			await openLoadedHome();

			await openNotifications();

			expect(
				await screen.findByText(NO_NOTIFICATIONS_MESSAGE),
			).toBeOnTheScreen();
		});

		it("shows the error with a way to try again, and the notifications after it", async () => {
			api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro ao buscar notificações."),
			);
			await openLoadedHome();

			await openNotifications();

			expect(
				await screen.findByText("Erro ao buscar notificações.", undefined, {
					timeout: 5000,
				}),
			).toBeOnTheScreen();

			serveNotifications(api);
			await fireEvent.press(screen.getByRole("button", { name: RETRY_LABEL }));

			expect(await screen.findByText(PLAN_READY.title)).toBeOnTheScreen();
		});

		it("loads the next page when the end of the list is reached", async () => {
			api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
				notificationsPage([PLAN_READY], "http://api/notifications/?page=2"),
			);
			api.on("GET", `${NOTIFICATIONS_PATH}?page=2`, () =>
				notificationsPage([REMINDER]),
			);
			await openLoadedHome();
			await openNotifications();
			await screen.findByText(PLAN_READY.title);

			await fireEvent(screen.getByTestId("notifications-list"), "endReached");

			expect(await screen.findByText(REMINDER.title)).toBeOnTheScreen();
			expect(notificationRequests(api)).toHaveLength(2);
		});

		it("offers to ask again when the next page fails, without insisting by itself", async () => {
			api.on("GET", `${NOTIFICATIONS_PATH}?page=1`, () =>
				notificationsPage([PLAN_READY], "http://api/notifications/?page=2"),
			);
			api.failNetwork("GET", `${NOTIFICATIONS_PATH}?page=2`);
			await openLoadedHome();
			await openNotifications();
			await screen.findByText(PLAN_READY.title);

			await fireEvent(screen.getByTestId("notifications-list"), "endReached");

			expect(
				await screen.findByText(OFFLINE_MESSAGE, undefined, { timeout: 5000 }),
			).toBeOnTheScreen();
			const requestsAfterFailure = notificationRequests(api).length;
			await fireEvent(screen.getByTestId("notifications-list"), "endReached");
			expect(notificationRequests(api)).toHaveLength(requestsAfterFailure);

			api.on("GET", `${NOTIFICATIONS_PATH}?page=2`, () =>
				notificationsPage([REMINDER]),
			);
			await fireEvent.press(
				screen.getByRole("button", { name: "Carregar mais notificações" }),
			);

			expect(await screen.findByText(REMINDER.title)).toBeOnTheScreen();
		});
	});

	describe("Atividade do dia", () => {
		it("shows the three numbers of the daily summary of the API", async () => {
			await openLoadedHome();

			expect(
				screen.getByRole("header", { name: "Atividade do dia" }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("1 Planos")).toBeOnTheScreen();
			expect(screen.getByLabelText("2 Aulas")).toBeOnTheScreen();
			expect(screen.getByLabelText("3 Atividades")).toBeOnTheScreen();
		});

		it("asks the API for the summary of today only", async () => {
			await openLoadedHome();

			const requests = api.requestsToAnyQuery("GET", SUMMARY_PATH);
			const today = dayWindow();
			expect(requests.map(queryParamsOf)).toEqual([
				{ starts_after: today.startsAfter, starts_before: today.startsBefore },
			]);
		});

		it("shows zero in every counter when there is nothing today", async () => {
			serveDailySummary(api, { lesson_plans: 0, lessons: 0, activities: 0 });
			await openHome();

			expect(await screen.findByLabelText("0 Planos")).toBeOnTheScreen();
			expect(screen.getByLabelText("0 Aulas")).toBeOnTheScreen();
			expect(screen.getByLabelText("0 Atividades")).toBeOnTheScreen();
		});

		it("announces the loading until the summary arrives", async () => {
			const summaryGate = deferred<FakeApiResponse>();
			api.onAnyQuery("GET", SUMMARY_PATH, () => summaryGate.promise);
			await openHome();

			expect(
				await screen.findByRole("progressbar", {
					name: COUNTERS_LOADING_LABEL,
				}),
			).toBeOnTheScreen();

			await act(async () =>
				summaryGate.resolve({ status: 200, body: DEFAULT_SUMMARY }),
			);

			expect(await screen.findByLabelText("3 Atividades")).toBeOnTheScreen();
			expect(
				screen.queryByRole("progressbar", { name: COUNTERS_LOADING_LABEL }),
			).toBeNull();
		});

		it("shows the error with a way to try again, and the counters after it", async () => {
			api.onAnyQuery("GET", SUMMARY_PATH, () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso ao resumo."),
			);
			await openHome();

			expect(
				await screen.findByText("Você não tem acesso ao resumo."),
			).toBeOnTheScreen();
			expect(screen.queryByLabelText(/ Aulas$/)).toBeNull();

			serveDailySummary(api);
			await fireEvent.press(screen.getByRole("button", { name: RETRY_LABEL }));

			expect(await screen.findByLabelText("3 Atividades")).toBeOnTheScreen();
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

		it("goes back from the creation to Planos de Aula, not to Início", async () => {
			const { router } = await openLoadedHome();
			await fireEvent.press(
				screen.getByRole("button", { name: "Criar Plano com IARA" }),
			);

			await pressBackArrow();

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				await screen.findByRole("header", { name: LESSON_PLANS_TITLE }),
			).toBeOnTheScreen();
		});

		describe("after the plan is created", () => {
			beforeEach(() => {
				api.on("POST", LESSON_PLANS_PATH, () => ({
					status: 202,
					body: CREATED_PLAN,
				}));
				api.on("GET", lessonPlanPath(CREATED_PLAN.id), () => ({
					status: 200,
					body: CREATED_PLAN,
				}));
			});

			it("goes back from the plan to Planos de Aula, with the access to Minhas Aulas and Minhas Atividades", async () => {
				const { router } = await openLoadedHome();
				await createPlanFromHome();
				expect(router.getPathname()).toBe(`/lesson-plans/${CREATED_PLAN.id}`);

				await pressBackArrow();

				expect(router.getPathname()).toBe("/lesson-plans");
				expect(
					await screen.findByRole("header", { name: LESSON_PLANS_TITLE }),
				).toBeOnTheScreen();
				expect(
					screen.getByRole("link", { name: "Minhas aulas" }),
				).toBeOnTheScreen();
				expect(
					screen.getByRole("link", { name: "Minhas atividades" }),
				).toBeOnTheScreen();
			});

			it("opens Planos de Aula from its tab, not the plan, after leaving for Início", async () => {
				const { router } = await openLoadedHome();
				await createPlanFromHome();
				await pressTab("Início");
				// A pilha da aba deixada só volta à tela inicial quando a troca de aba termina de animar.
				await waitFor(() =>
					expect(
						screen.queryByRole("header", {
							name: CREATED_PLAN.title,
							includeHiddenElements: true,
						}),
					).toBeNull(),
				);

				await pressTab(LESSON_PLANS_TITLE);

				expect(router.getPathname()).toBe("/lesson-plans");
				expect(
					await screen.findByRole("header", { name: LESSON_PLANS_TITLE }),
				).toBeOnTheScreen();
			});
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

		it("goes back from the opened plan to Planos de Aula, not to Início", async () => {
			const { router } = await openLoadedHome();
			await fireEvent.press(
				screen.getByRole("link", { name: new RegExp(`^${COLD_WAR.title},`) }),
			);

			await pressBackArrow();

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				await screen.findByRole("header", { name: LESSON_PLANS_TITLE }),
			).toBeOnTheScreen();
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

			// Os contadores vêm do resumo do dia: só "Planos recentes" mostra o erro.
			expect(
				await screen.findAllByText("Você não tem acesso aos planos."),
			).toHaveLength(1);
			expect(await screen.findByLabelText("1 Planos")).toBeOnTheScreen();

			serveLessonPlans(api, DEFAULT_PLANS);
			for (const retryButton of retryButtons()) {
				await fireEvent.press(retryButton);
			}

			await waitFor(() => expect(recentPlanLinks()).toHaveLength(3));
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

		it("shows each card with its cover: the cover field, else the first image", async () => {
			serveWellbeing(api, { modules: [MINDFUL_BREAK, BREATHE, SLEEP_WELL] });
			await openHome();

			const carousel = await screen.findByTestId("home-wellbeing-carousel");

			expect(
				within(carousel)
					.getAllByTestId("expo-image", { includeHiddenElements: true })
					.map((image) => image.props.source),
			).toEqual([MODULE_COVER_URL, COVER_IMAGE.file]);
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
			const card = screen.getByRole("link", {
				name: wellbeingCardName("Corpo e mente"),
			});

			await fireEvent.press(within(card).getByText("Leia Mais"));

			expect(router.getPathname()).toBe(`/wellbeing/${BODY_AND_MIND.id}`);
		});

		it("opens the module when its card is pressed outside Leia Mais", async () => {
			const { router } = await openLoadedHome();
			const carousel = screen.getByTestId("home-wellbeing-carousel");

			await fireEvent.press(within(carousel).getByText(BODY_AND_MIND.title));

			expect(router.getPathname()).toBe(`/wellbeing/${BODY_AND_MIND.id}`);
		});

		it("goes back from the opened module to Bem-Estar, not to Início", async () => {
			const { router } = await openLoadedHome();
			const carousel = screen.getByTestId("home-wellbeing-carousel");
			await fireEvent.press(within(carousel).getByText(BODY_AND_MIND.title));
			await screen.findByRole("header", { name: BODY_AND_MIND.title });

			await pressBackArrow();

			expect(router.getPathname()).toBe("/wellbeing");
			expect(
				await screen.findByRole("header", { name: "Bem-Estar" }),
			).toBeOnTheScreen();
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
				await screen.findByRole("link", { name: wellbeingCardName("Respire") }),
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
				await screen.findByRole("link", { name: wellbeingCardName("Respire") }),
			).toBeOnTheScreen();
		});
	});

	describe("without connection", () => {
		function cacheEverything() {
			queryClient.setQueryData(queryKeys.me, TEACHER);
			queryClient.setQueryData(queryKeys.lessonPlansList, {
				pages: [lessonPlansPage(DEFAULT_PLANS)],
				pageParams: [1],
			});
			queryClient.setQueryData(
				queryKeys.dailySummary(dayWindow()),
				DEFAULT_SUMMARY,
			);
			queryClient.setQueryData(queryKeys.wellbeingCategories, [MENTAL_HEALTH]);
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [BREATHE]);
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
				screen.getByRole("link", { name: wellbeingCardName("Respire") }),
			).toBeOnTheScreen();
		});

		it("shows the connection message in every block that has nothing in the cache", async () => {
			await act(async () => onlineManager.setOnline(false));
			await openHome();

			expect(await screen.findAllByText(OFFLINE_MESSAGE)).toHaveLength(3);
			expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();
			expect(api.requestsToAnyQuery("GET", SUMMARY_PATH)).toHaveLength(0);
		});

		it("shows the notifications left in the cache, with the warning", async () => {
			cacheEverything();
			queryClient.setQueryData(queryKeys.notifications, {
				pages: [notificationsPage([PLAN_READY]).body],
				pageParams: [1],
			});
			await act(async () => onlineManager.setOnline(false));
			await openHome();
			await screen.findByRole("header", { name: GREETING });

			await openNotifications();

			expect(screen.getByText(PLAN_READY.title)).toBeOnTheScreen();
			expect(screen.getAllByLabelText(OFFLINE_NOTICE_MESSAGE)).toHaveLength(2);
			expect(notificationRequests(api)).toHaveLength(0);
		});

		it("says there is no connection when the notifications were never loaded", async () => {
			cacheEverything();
			await act(async () => onlineManager.setOnline(false));
			await openHome();
			await screen.findByRole("header", { name: GREETING });

			await openNotifications();

			expect(await screen.findByText(OFFLINE_MESSAGE)).toBeOnTheScreen();
			expect(notificationRequests(api)).toHaveLength(0);
		});
	});
});
