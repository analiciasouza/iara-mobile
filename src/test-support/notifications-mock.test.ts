import * as Notifications from "expo-notifications";

import {
	answerPermissionRequest,
	MOCK_EXPO_PUSH_TOKEN,
	notificationResponse,
	openAppFromNotification,
	resetNotificationsMock,
	setNotificationPermission,
	tapNotification,
} from "./notifications-mock";

const DATA = { activity_id: "3f2a1b4c-5d6e-4f70-8a9b-0c1d2e3f4a5b" };

describe("notifications mock (test support)", () => {
	beforeEach(() => {
		resetNotificationsMock();
	});

	it("starts as a device where notifications were denied, with no tapped notification", async () => {
		await expect(Notifications.getPermissionsAsync()).resolves.toMatchObject({
			status: "denied",
			granted: false,
		});
		await expect(
			Notifications.requestPermissionsAsync(),
		).resolves.toMatchObject({ status: "denied" });
		expect(Notifications.getLastNotificationResponse()).toBeNull();
		await expect(
			Notifications.getExpoPushTokenAsync({ projectId: "project" }),
		).resolves.toEqual({ type: "expo", data: MOCK_EXPO_PUSH_TOKEN });
	});

	it("reports the permission status the test chooses", async () => {
		setNotificationPermission("undetermined");

		await expect(Notifications.getPermissionsAsync()).resolves.toMatchObject({
			status: "undetermined",
			canAskAgain: true,
		});
	});

	it("answers the permission request and keeps the answer as the new status", async () => {
		setNotificationPermission("undetermined");
		answerPermissionRequest("granted");

		await expect(
			Notifications.requestPermissionsAsync(),
		).resolves.toMatchObject({ status: "granted", granted: true });
		await expect(Notifications.getPermissionsAsync()).resolves.toMatchObject({
			status: "granted",
		});
	});

	it("builds a response with the data of the push", () => {
		expect(
			notificationResponse(DATA).notification.request.content.data,
		).toEqual(DATA);
	});

	it("delivers a tap to whoever listens, until the listener is removed", () => {
		const listener = jest.fn();
		const subscription =
			Notifications.addNotificationResponseReceivedListener(listener);

		tapNotification(DATA);
		subscription.remove();
		tapNotification(DATA);

		expect(listener).toHaveBeenCalledTimes(1);
		expect(listener.mock.calls[0][0].notification.request.content.data).toEqual(
			DATA,
		);
	});

	it("keeps the response that opened the app until it is reset", () => {
		openAppFromNotification(DATA);

		expect(
			Notifications.getLastNotificationResponse()?.notification.request.content
				.data,
		).toEqual(DATA);

		resetNotificationsMock();

		expect(Notifications.getLastNotificationResponse()).toBeNull();
	});
});
