import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";
import { router as appRouter, Stack } from "expo-router";
import {
	act,
	cleanup,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { Text } from "react-native";

import { snoozeRemindersPrompt } from "@/push/reminders-prompt";
import { deferred } from "@/test-support/fake-api";
import {
	resetNotificationsMock,
	setNotificationPermission,
} from "@/test-support/notifications-mock";

import { useRemindersPrompt } from "./use-reminders-prompt";

function HomeScreen() {
	useRemindersPrompt();
	return <Text>Início</Text>;
}

function EnableRemindersScreen() {
	return <Text>Ativar lembretes</Text>;
}

const ROUTES = {
	_layout: () => <Stack screenOptions={{ headerShown: false }} />,
	index: HomeScreen,
	"enable-reminders": EnableRemindersScreen,
};

async function openHome() {
	const router = renderRouter(ROUTES);
	await router;
	// Deixa a leitura da permissão e do AsyncStorage terminar.
	await act(async () => {});
	return { router };
}

describe("useRemindersPrompt", () => {
	beforeEach(async () => {
		resetNotificationsMock();
		await AsyncStorage.clear();
	});

	afterEach(async () => {
		await cleanup();
	});

	it("opens Ativar lembretes once while the permission was never asked", async () => {
		setNotificationPermission("undetermined");

		const { router } = await openHome();

		expect(await screen.findByText("Ativar lembretes")).toBeOnTheScreen();
		expect(router.getPathname()).toBe("/enable-reminders");
		expect(Notifications.getPermissionsAsync).toHaveBeenCalledTimes(1);
	});

	it.each(["granted", "denied"] as const)(
		"stays on the home screen when the permission is %s",
		async (status) => {
			setNotificationPermission(status);

			const { router } = await openHome();

			expect(router.getPathname()).toBe("/");
			expect(screen.queryByText("Ativar lembretes")).not.toBeOnTheScreen();
		},
	);

	it("stays on the home screen within 7 days after Agora Não", async () => {
		setNotificationPermission("undetermined");
		await snoozeRemindersPrompt();

		const { router } = await openHome();

		expect(router.getPathname()).toBe("/");
	});

	it("does not navigate when the home screen is gone before the answer arrives", async () => {
		const permission = deferred<Notifications.NotificationPermissionsStatus>();
		jest
			.mocked(Notifications.getPermissionsAsync)
			.mockReturnValueOnce(permission.promise);
		await openHome();
		const push = jest.spyOn(appRouter, "push");

		await cleanup();
		await act(async () =>
			permission.resolve({
				status: Notifications.PermissionStatus.UNDETERMINED,
				granted: false,
				canAskAgain: true,
				expires: "never",
			}),
		);

		expect(push).not.toHaveBeenCalled();
		push.mockRestore();
	});
});
