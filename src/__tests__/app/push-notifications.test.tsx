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
import * as SecureStore from "expo-secure-store";

import {
	clearPushDeviceId,
	readPushDeviceId,
} from "@/auth/push-device-storage";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import { READING, serveActivities } from "@/test-support/activity-fixtures";
import { type FakeApi, installFakeApi } from "@/test-support/fake-api";
import { freezeDateAt, serveLessons } from "@/test-support/lesson-fixtures";
import { serveLessonPlans } from "@/test-support/lesson-plan-fixtures";
import {
	MOCK_EXPO_PUSH_TOKEN,
	openAppFromNotification,
	resetNotificationsMock,
	setNotificationPermission,
	tapNotification,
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
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const CREDENTIALS = { email: TEACHER.email, password: "Senha@123" };
const HOME_GREETING = /^Olá/;
const DEVICES_PATH = "/notifications/devices/";
const DEVICE_ID = "7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01";
const ACTIVITY_URL = `/lesson-plans/activities/${READING.id}`;
const ACTIVITIES_URL = "/lesson-plans/activities";

describe("push notifications in the app", () => {
	let api: FakeApi;

	function registrations() {
		return api.requestsTo("POST", DEVICES_PATH).map(({ body }) => body);
	}

	// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
	// uma promise, entregaria o resultado dela, sem `getPathname`.
	async function openApp() {
		const router = renderRouter(APP_DIRECTORY);
		await router;
		await screen.findAllByRole("header");
		return { router };
	}

	beforeEach(async () => {
		freezeDateAt();
		resetNotificationsMock();
		api = installFakeApi();
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		// O backend devolve o registro inteiro, com o `id` que o logout usa.
		api.on("POST", DEVICES_PATH, ({ body }) => ({
			status: 201,
			body: {
				id: DEVICE_ID,
				...(body as object),
				is_active: true,
				created_at: "2026-09-14T12:00:00Z",
				updated_at: "2026-09-14T12:00:00Z",
			},
		}));
		api.on("POST", "/auth/token/", () => ({
			status: 200,
			body: { ...CREDENTIALS, ...TOKEN_PAIR },
		}));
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
		await clearPushDeviceId();
		await AsyncStorage.clear();
		jest.useRealTimers();
	});

	describe("registration", () => {
		it("registers the device when the app opens with a restored session and the permission granted", async () => {
			setNotificationPermission("granted");

			await openApp();

			await waitFor(() =>
				expect(registrations()).toEqual([
					{ expo_token: MOCK_EXPO_PUSH_TOKEN, platform: "IOS" },
				]),
			);
			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
			// Guardado para o logout remover o aparelho no backend.
			await waitFor(() =>
				expect(SecureStore.setItemAsync).toHaveBeenCalledWith(
					expect.any(String),
					DEVICE_ID,
				),
			);
			await expect(readPushDeviceId()).resolves.toBe(DEVICE_ID);
		});

		it("registers the device again at every login", async () => {
			await clearTokenPair();
			setNotificationPermission("granted");
			await openApp();
			expect(registrations()).toHaveLength(0);

			await fireEvent.changeText(
				screen.getByLabelText("Digite seu e-mail"),
				CREDENTIALS.email,
			);
			await fireEvent.changeText(
				screen.getByLabelText("Digite sua senha"),
				CREDENTIALS.password,
			);
			await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			await waitFor(() => expect(registrations()).toHaveLength(1));
		});

		it("opens the app normally when the registration fails", async () => {
			setNotificationPermission("granted");
			api.failNetwork("POST", DEVICES_PATH);

			const { router } = await openApp();

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/");
		});

		it("neither registers nor asks without a session", async () => {
			await clearTokenPair();
			setNotificationPermission("granted");

			await openApp();
			await act(async () => {});

			expect(registrations()).toHaveLength(0);
			expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
		});
	});

	describe("tapping a notification", () => {
		it("opens the activity of the reminder tapped while the app is open", async () => {
			const { router } = await openApp();

			await act(async () => tapNotification({ activity_id: READING.id }));

			expect(
				await screen.findByRole("header", { name: READING.title }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe(ACTIVITY_URL);
			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Planos de Aula"]);
		});

		it("opens the activity of the reminder that opened the closed app", async () => {
			openAppFromNotification({ activity_id: READING.id });

			const { router } = await openApp();

			expect(
				await screen.findByRole("header", { name: READING.title }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe(ACTIVITY_URL);
			expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
		});

		it("opens Minhas Atividades for a reminder without a valid activity_id", async () => {
			const { router } = await openApp();

			await act(async () => tapNotification({ activity_id: 42 }));

			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));
		});

		// O toque navega com `router.push` a partir da tela aberta, e não pela URL: o voltar desfaz
		// esse passo e cai na tela em que a pessoa estava (aqui, o Início), não em Planos de Aula,
		// que é para onde volta a atividade aberta por link (`TODO.md` 5.34).
		it("goes back to the screen that was open when the reminder was tapped", async () => {
			const { router } = await openApp();
			await act(async () => tapNotification({ activity_id: READING.id }));
			await screen.findByRole("header", { name: READING.title });

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
		});

		it("goes back to Início from the activity of the reminder that opened the closed app", async () => {
			openAppFromNotification({ activity_id: READING.id });
			const { router } = await openApp();
			await screen.findByRole("header", { name: READING.title });

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
		});

		it("goes back to the screen that was open from Minhas Atividades opened by a reminder without activity_id", async () => {
			const { router } = await openApp();
			await act(async () => tapNotification(undefined));
			await waitFor(() => expect(router.getPathname()).toBe(ACTIVITIES_URL));

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
		});
	});
});
