import { renderHook } from "@testing-library/react-native";
import * as Notifications from "expo-notifications";

import { isRunningInExpoGo } from "@/lib/expo-go";
import {
	resetNotificationsMock,
	setNotificationPermission,
} from "@/test-support/notifications-mock";

import {
	showNotificationsWhileAppIsOpen,
	usePushNotifications,
} from "./notification-handlers";
import { loadNotifications, notifications } from "./notifications-module";
import {
	readNotificationPermission,
	registerDeviceIfPermitted,
	requestPermissionAndRegister,
} from "./register-device";
import { shouldOfferRemindersPrompt } from "./reminders-prompt";

// O módulo de notificações é decidido na importação: com o mock respondendo Expo Go, todos os
// módulos de push deste arquivo carregam como no Expo Go.
jest.mock("@/lib/expo-go", () => ({
	isRunningInExpoGo: jest.fn(() => true),
}));

describe("notifications module", () => {
	beforeEach(() => {
		resetNotificationsMock();
		jest.mocked(isRunningInExpoGo).mockReturnValue(true);
	});

	describe("loadNotifications", () => {
		it("leaves expo-notifications out in Expo Go", () => {
			expect(loadNotifications()).toBeNull();
			expect(notifications).toBeNull();
		});

		it("loads expo-notifications in a build of the app itself", () => {
			jest.mocked(isRunningInExpoGo).mockReturnValue(false);

			// O `import * as` embrulha o módulo num objeto próprio: a comparação é pela função exportada.
			expect(loadNotifications()?.setNotificationHandler).toBe(
				Notifications.setNotificationHandler,
			);
		});
	});

	describe("push in Expo Go", () => {
		// A permissão concedida mostra que é o Expo Go, e não a falta de permissão, que desliga o push.
		beforeEach(() => {
			setNotificationPermission("granted");
		});

		it("does not set the handler that shows notifications with the app open", () => {
			showNotificationsWhileAppIsOpen();

			expect(Notifications.setNotificationHandler).not.toHaveBeenCalled();
		});

		it("has no notification permission to read", async () => {
			await expect(readNotificationPermission()).resolves.toBeNull();
		});

		it("does not register the device", async () => {
			await expect(registerDeviceIfPermitted()).resolves.toBe(
				"unsupported-device",
			);
			expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
		});

		it("does not ask for the permission", async () => {
			await expect(requestPermissionAndRegister()).resolves.toBe(
				"unsupported-device",
			);
			expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
		});

		it("does not offer the reminders screen", async () => {
			setNotificationPermission("undetermined");

			await expect(shouldOfferRemindersPrompt()).resolves.toBe(false);
		});

		it("does not listen to notification taps with a session", () => {
			renderHook(() => usePushNotifications(true));

			expect(Notifications.getLastNotificationResponse).not.toHaveBeenCalled();
			expect(
				Notifications.addNotificationResponseReceivedListener,
			).not.toHaveBeenCalled();
		});
	});
});
