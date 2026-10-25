import * as Notifications from "expo-notifications";
import { Stack } from "expo-router";
import {
	act,
	cleanup,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import { Text } from "react-native";

import { bindApiAuth } from "@/api/client";
import { type FakeApi, installFakeApi } from "@/test-support/fake-api";
import {
	notificationResponse,
	openAppFromNotification,
	resetNotificationsMock,
	setNotificationPermission,
	tapNotification,
} from "@/test-support/notifications-mock";

import {
	routeForNotification,
	showNotificationsWhileAppIsOpen,
	usePushNotifications,
} from "./notification-handlers";

// No Jest, a configuração do Expo não traz o `extra` do `app.json`: sem o `projectId`, o
// registro não pediria o token.
jest.mock("expo-constants", () => ({
	__esModule: true,
	ExecutionEnvironment:
		jest.requireActual("expo-constants").ExecutionEnvironment,
	default: {
		expoConfig: { extra: { eas: { projectId: "eas-project-id" } } },
	},
}));

const ACTIVITY_ID = "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b";
const DEVICES_PATH = "/notifications/devices/";

function textScreen(text: string) {
	return function TextScreen() {
		return <Text>{text}</Text>;
	};
}

function layoutWithSession(isSignedIn: boolean) {
	return function PushLayout() {
		usePushNotifications(isSignedIn);
		return <Stack screenOptions={{ headerShown: false }} />;
	};
}

function routesWithSession(isSignedIn: boolean) {
	return {
		_layout: layoutWithSession(isSignedIn),
		index: textScreen("Início"),
		"lesson-plans/activities/index": textScreen("Minhas Atividades"),
		"lesson-plans/activities/[id]": textScreen("Detalhe da atividade"),
	};
}

describe("notification handlers", () => {
	beforeEach(() => {
		resetNotificationsMock();
	});

	describe("showNotificationsWhileAppIsOpen", () => {
		it("shows the banner and plays the sound of a push that arrives with the app open", async () => {
			showNotificationsWhileAppIsOpen();

			const [[handler]] = jest.mocked(Notifications.setNotificationHandler).mock
				.calls;
			const behavior = await handler?.handleNotification(
				notificationResponse({}).notification,
			);

			expect(behavior).toEqual({
				shouldShowBanner: true,
				shouldShowList: true,
				shouldPlaySound: true,
				shouldSetBadge: false,
			});
		});
	});

	describe("routeForNotification", () => {
		it("opens the activity whose id comes in the push", () => {
			expect(
				routeForNotification(
					notificationResponse({ activity_id: ACTIVITY_ID }),
				),
			).toEqual({
				pathname: "/lesson-plans/activities/[id]",
				params: { id: ACTIVITY_ID },
			});
		});

		it.each([
			["without data", undefined],
			["without activity_id", {}],
			["with an activity_id that is not a text", { activity_id: 42 }],
			["with an activity_id that is not a UUID", { activity_id: "../etc" }],
			["with an empty activity_id", { activity_id: "" }],
		])("opens the activities list for a push %s", (_case, data) => {
			expect(routeForNotification(notificationResponse(data))).toBe(
				"/lesson-plans/activities",
			);
		});
	});

	describe("usePushNotifications", () => {
		let api: FakeApi;
		let unbindAuth: () => void;

		beforeEach(() => {
			api = installFakeApi();
			api.on("POST", DEVICES_PATH, ({ body }) => ({ status: 201, body }));
			unbindAuth = bindApiAuth({
				getAccessToken: () => "access-token",
				onUnauthorized: async () => false,
			});
		});

		afterEach(async () => {
			await cleanup();
			unbindAuth();
		});

		async function openApp(isSignedIn: boolean) {
			const router = renderRouter(routesWithSession(isSignedIn));
			await router;
			return { router };
		}

		it("registers the device silently when the permission was already granted", async () => {
			setNotificationPermission("granted");

			await openApp(true);

			await waitFor(() =>
				expect(api.requestsTo("POST", DEVICES_PATH)).toHaveLength(1),
			);
			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
		});

		it("never asks for the permission when it was not granted", async () => {
			setNotificationPermission("undetermined");

			await openApp(true);

			await waitFor(() =>
				expect(Notifications.getPermissionsAsync).toHaveBeenCalled(),
			);
			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
			expect(api.requestsTo("POST", DEVICES_PATH)).toHaveLength(0);
		});

		it("opens the activity of the notification tapped while the app is open", async () => {
			const { router } = await openApp(true);

			await act(async () => tapNotification({ activity_id: ACTIVITY_ID }));

			expect(await screen.findByText("Detalhe da atividade")).toBeOnTheScreen();
			expect(router.getPathname()).toBe(
				`/lesson-plans/activities/${ACTIVITY_ID}`,
			);
		});

		it("opens the activities list for a tapped notification without activity_id", async () => {
			const { router } = await openApp(true);

			await act(async () => tapNotification(undefined));

			expect(await screen.findByText("Minhas Atividades")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/lesson-plans/activities");
		});

		it("opens the activity of the notification that opened the closed app, only once", async () => {
			openAppFromNotification({ activity_id: ACTIVITY_ID });

			const { router } = await openApp(true);

			expect(await screen.findByText("Detalhe da atividade")).toBeOnTheScreen();
			expect(router.getPathname()).toBe(
				`/lesson-plans/activities/${ACTIVITY_ID}`,
			);
			expect(Notifications.clearLastNotificationResponse).toHaveBeenCalled();
		});

		it("does nothing without a session", async () => {
			setNotificationPermission("granted");
			openAppFromNotification({ activity_id: ACTIVITY_ID });

			const { router } = await openApp(false);
			await act(async () => tapNotification({ activity_id: ACTIVITY_ID }));

			expect(router.getPathname()).toBe("/");
			expect(Notifications.getPermissionsAsync).not.toHaveBeenCalled();
			expect(
				Notifications.addNotificationResponseReceivedListener,
			).not.toHaveBeenCalled();
			expect(api.requestsTo("POST", DEVICES_PATH)).toHaveLength(0);
		});

		it("stops listening to taps when the session ends", async () => {
			await openApp(true);
			const [subscription] = jest.mocked(
				Notifications.addNotificationResponseReceivedListener,
			).mock.results;
			const remove = jest.spyOn(subscription.value, "remove");

			await cleanup();

			expect(remove).toHaveBeenCalledTimes(1);
		});
	});
});
