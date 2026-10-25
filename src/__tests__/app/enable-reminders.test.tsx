import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { Colors } from "@/constants/theme";
import { queryClient } from "@/lib/query-client";
import { REMINDERS_SNOOZE_DAYS } from "@/push/reminders-prompt";
import { serveActivities } from "@/test-support/activity-fixtures";
import {
	deferred,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import { serveLessons } from "@/test-support/lesson-fixtures";
import { serveLessonPlans } from "@/test-support/lesson-plan-fixtures";
import {
	answerPermissionRequest,
	MOCK_EXPO_PUSH_TOKEN,
	resetNotificationsMock,
	setNotificationPermission,
} from "@/test-support/notifications-mock";
import { serveWellbeing } from "@/test-support/wellbeing-fixtures";

// No Jest, a configuração do Expo não traz o `extra` do `app.json`: sem o `projectId`, o
// registro não pediria o token. O resto da configuração continua a do Jest.
jest.mock("expo-constants", () => {
	const actual = jest.requireActual("expo-constants");
	return {
		__esModule: true,
		ExecutionEnvironment: actual.ExecutionEnvironment,
		default: {
			...actual.default,
			expoConfig: { extra: { eas: { projectId: "eas-project-id" } } },
		},
	};
});

const APP_DIRECTORY = "./src/app";
const SCREEN_URL = "/enable-reminders";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const HEADING = "Ative os lembretes de atividades do IARA";
const SUPPORT_TEXT =
	"O IARA avisa você no momento certo sobre tarefas pendentes, início de aulas e fechamento de notas, sem sobrecarregar seu dia.";
const BENEFITS = [
	"Lembretes pontuais. Avisos calibrados para atividades com horário fixo de aplicação e correção.",
	"Avisos prévios de planejamento. Antecipe planos de aula e submissões pendentes sem correria de última hora.",
	"Respeito ao seu descanso. Silêncio total garantido nos períodos livres, noites e fins de semana.",
];
const ALLOW_LABEL = "Permitir Notificações";
const LATER_LABEL = "Agora Não (Lembrar mais tarde)";
const HOME_GREETING = /^Olá/;
const DEVICES_PATH = "/notifications/devices/";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const MAX_MICROTASK_TURNS = 50;

async function untilPermissionIsAsked() {
	const request = jest.mocked(Notifications.requestPermissionsAsync);
	for (
		let turn = 0;
		turn < MAX_MICROTASK_TURNS && request.mock.calls.length === 0;
		turn += 1
	) {
		await Promise.resolve();
	}
	expect(request).toHaveBeenCalledTimes(1);
}

describe("enable reminders screen", () => {
	let api: FakeApi;

	function registrations() {
		return api.requestsTo("POST", DEVICES_PATH).map(({ body }) => body);
	}

	// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
	// uma promise, entregaria o resultado dela, sem `getPathname`.
	async function openApp(initialUrl?: string) {
		const router = renderRouter(APP_DIRECTORY, { initialUrl });
		await router;
		await screen.findAllByRole("header");
		return { router };
	}

	async function openScreenFromHome() {
		setNotificationPermission("undetermined");
		const opened = await openApp();
		await screen.findByRole("header", { name: HEADING });
		return opened;
	}

	beforeEach(async () => {
		resetNotificationsMock();
		api = installFakeApi();
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		api.on("POST", DEVICES_PATH, ({ body }) => ({ status: 201, body }));
		serveLessonPlans(api);
		serveLessons(api);
		serveActivities(api);
		serveWellbeing(api);
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		await queryClient.cancelQueries();
		queryClient.clear();
		await clearTokenPair();
		await AsyncStorage.clear();
		jest.useRealTimers();
	});

	describe("when it appears", () => {
		it("opens over the home screen while the permission was never asked", async () => {
			const { router } = await openScreenFromHome();

			expect(router.getPathname()).toBe(SCREEN_URL);
			expect(router.getSegments()).toEqual([
				"(app)",
				"(home)",
				"enable-reminders",
			]);
		});

		it.each(["granted", "denied"] as const)(
			"does not appear when the permission is %s",
			async (status) => {
				setNotificationPermission(status);

				const { router } = await openApp();
				await screen.findByRole("header", { name: HOME_GREETING });
				await act(async () => {});

				expect(router.getPathname()).toBe("/");
				expect(
					screen.queryByRole("header", { name: HEADING }),
				).not.toBeOnTheScreen();
			},
		);

		it("does not appear again within 7 days after Agora Não", async () => {
			await openScreenFromHome();
			await fireEvent.press(screen.getByRole("button", { name: LATER_LABEL }));
			await screen.findByRole("header", { name: HOME_GREETING });
			await cleanup();

			const { router } = await openApp();
			await act(async () => {});

			expect(router.getPathname()).toBe("/");
		});

		it("appears again once 7 days have passed since Agora Não", async () => {
			const sevenDaysAgo = Date.now() - REMINDERS_SNOOZE_DAYS * ONE_DAY_MS;
			await AsyncStorage.setItem(
				"iara.reminders-snoozed-at",
				new Date(sevenDaysAgo).toISOString(),
			);

			const { router } = await openScreenFromHome();

			expect(router.getPathname()).toBe(SCREEN_URL);
		});
	});

	describe("content", () => {
		it("keeps the tab bar with Início selected and the back arrow, without a screen title", async () => {
			await openScreenFromHome();

			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Início"]);
			expect(screen.getByRole("button", { name: "Voltar" })).toBeOnTheScreen();
			expect(
				screen.queryByRole("header", { name: "Planos de Aula" }),
			).not.toBeOnTheScreen();
		});

		it("explains the benefits before asking, as in the design", async () => {
			await openScreenFromHome();

			expect(screen.getByRole("header", { name: HEADING })).toBeOnTheScreen();
			expect(screen.getByText(SUPPORT_TEXT)).toBeOnTheScreen();
			for (const benefit of BENEFITS) {
				expect(screen.getByLabelText(benefit)).toBeOnTheScreen();
			}
			expect(
				screen.getByRole("button", { name: ALLOW_LABEL }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("button", { name: LATER_LABEL }),
			).toBeOnTheScreen();
		});

		it("draws the bell before Permitir Notificações and Agora Não in gray, as in the design", async () => {
			await openScreenFromHome();

			const [bell, allowText] = screen.getByRole("button", {
				name: ALLOW_LABEL,
			}).children;
			expect(allowText).toBe(screen.getByText(ALLOW_LABEL));
			expect(bell).toHaveProp("stroke", Colors["on-primary"]);
			expect(String(screen.getByText(LATER_LABEL).props.className)).toContain(
				"text-neutral",
			);
		});

		it("does not ask for the permission before the person chooses", async () => {
			await openScreenFromHome();

			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
		});
	});

	describe("Permitir Notificações", () => {
		it("asks for the permission, registers the device and goes back to the home screen", async () => {
			const { router } = await openScreenFromHome();
			answerPermissionRequest("granted");

			await fireEvent.press(screen.getByRole("button", { name: ALLOW_LABEL }));

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/");
			expect(registrations()).toEqual([
				{ expo_token: MOCK_EXPO_PUSH_TOKEN, platform: "IOS" },
			]);
		});

		it("goes back to the home screen without registering when the person denies", async () => {
			const { router } = await openScreenFromHome();
			answerPermissionRequest("denied");

			await fireEvent.press(screen.getByRole("button", { name: ALLOW_LABEL }));

			await waitFor(() => expect(router.getPathname()).toBe("/"));
			expect(registrations()).toHaveLength(0);
		});

		it("goes back to the home screen even when the registration fails", async () => {
			api.failNetwork("POST", DEVICES_PATH);
			const { router } = await openScreenFromHome();
			answerPermissionRequest("granted");

			await fireEvent.press(screen.getByRole("button", { name: ALLOW_LABEL }));

			await waitFor(() => expect(router.getPathname()).toBe("/"));
			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
		});

		it("shows progress and blocks both actions while the permission is being asked", async () => {
			await openScreenFromHome();
			const answer = deferred<Notifications.NotificationPermissionsStatus>();
			jest
				.mocked(Notifications.requestPermissionsAsync)
				.mockReturnValueOnce(answer.promise);

			// O toque só termina quando o diálogo responde, e a resposta é dada no fim do teste. Até
			// lá, só se espera o diálogo abrir, sem outro `act` por cima do `act` do próprio toque.
			const press = fireEvent.press(
				screen.getByRole("button", { name: ALLOW_LABEL }),
			);
			await untilPermissionIsAsked();

			expect(
				screen.getByRole("button", { name: ALLOW_LABEL }).props
					.accessibilityState,
			).toMatchObject({ busy: true, disabled: true });
			expect(screen.getByRole("button", { name: LATER_LABEL })).toBeDisabled();

			await act(async () => {
				answer.resolve({
					status: Notifications.PermissionStatus.DENIED,
					granted: false,
					canAskAgain: false,
					expires: "never",
				});
				await press;
			});
		});
	});

	describe("Agora Não", () => {
		it("saves the date on the device and goes back to the home screen without asking", async () => {
			const { router } = await openScreenFromHome();

			await fireEvent.press(screen.getByRole("button", { name: LATER_LABEL }));

			await waitFor(() => expect(router.getPathname()).toBe("/"));
			expect(
				await AsyncStorage.getItem("iara.reminders-snoozed-at"),
			).not.toBeNull();
			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
		});
	});

	describe("back arrow", () => {
		it("goes back to the home screen", async () => {
			const { router } = await openScreenFromHome();

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
		});

		it("goes to the home screen when the screen was opened straight from a link", async () => {
			const { router } = await openApp(SCREEN_URL);
			await screen.findByRole("header", { name: HEADING });

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
		});
	});
});
