import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Notifications from "expo-notifications";

import {
	resetNotificationsMock,
	setNotificationPermission,
} from "@/test-support/notifications-mock";

import {
	REMINDERS_SNOOZE_DAYS,
	shouldOfferRemindersPrompt,
	snoozeRemindersPrompt,
} from "./reminders-prompt";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SNOOZED_AT = Date.parse("2026-10-22T12:00:00.000Z");
const ONE_MINUTE_MS = 60 * 1000;

describe("reminders prompt", () => {
	beforeEach(async () => {
		resetNotificationsMock();
		await AsyncStorage.clear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("waits 7 days after Agora Não", () => {
		expect(REMINDERS_SNOOZE_DAYS).toBe(7);
	});

	describe("shouldOfferRemindersPrompt", () => {
		it("offers the screen while the permission was never asked", async () => {
			setNotificationPermission("undetermined");

			await expect(shouldOfferRemindersPrompt(SNOOZED_AT)).resolves.toBe(true);
		});

		it.each(["granted", "denied"] as const)(
			"does not offer the screen when the permission is %s",
			async (status) => {
				setNotificationPermission(status);

				await expect(shouldOfferRemindersPrompt(SNOOZED_AT)).resolves.toBe(
					false,
				);
			},
		);

		it("does not offer the screen within 7 days after Agora Não", async () => {
			setNotificationPermission("undetermined");
			await snoozeRemindersPrompt(SNOOZED_AT);

			const almostSevenDaysLater =
				SNOOZED_AT + REMINDERS_SNOOZE_DAYS * ONE_DAY_MS - ONE_MINUTE_MS;

			await expect(shouldOfferRemindersPrompt(SNOOZED_AT)).resolves.toBe(false);
			await expect(
				shouldOfferRemindersPrompt(almostSevenDaysLater),
			).resolves.toBe(false);
		});

		it("offers the screen again once 7 days have passed since Agora Não", async () => {
			setNotificationPermission("undetermined");
			await snoozeRemindersPrompt(SNOOZED_AT);

			const sevenDaysLater = SNOOZED_AT + REMINDERS_SNOOZE_DAYS * ONE_DAY_MS;

			await expect(shouldOfferRemindersPrompt(sevenDaysLater)).resolves.toBe(
				true,
			);
		});

		it("ignores a saved date it cannot read", async () => {
			setNotificationPermission("undetermined");
			await AsyncStorage.setItem("iara.reminders-snoozed-at", "not a date");

			await expect(shouldOfferRemindersPrompt(SNOOZED_AT)).resolves.toBe(true);
		});

		it("does not offer the screen when the permission cannot be read", async () => {
			jest
				.mocked(Notifications.getPermissionsAsync)
				.mockRejectedValueOnce(new Error("permissions unavailable"));

			await expect(shouldOfferRemindersPrompt(SNOOZED_AT)).resolves.toBe(false);
		});

		it("uses the current time when none is given", async () => {
			setNotificationPermission("undetermined");
			await snoozeRemindersPrompt();

			await expect(shouldOfferRemindersPrompt()).resolves.toBe(false);
		});
	});

	describe("snoozeRemindersPrompt", () => {
		it("saves on the device the date Agora Não was pressed", async () => {
			await snoozeRemindersPrompt(SNOOZED_AT);

			const saved = await AsyncStorage.getItem("iara.reminders-snoozed-at");
			expect(saved).toBe("2026-10-22T12:00:00.000Z");
		});

		it("does not throw when the device cannot save", async () => {
			jest
				.mocked(AsyncStorage.setItem)
				.mockRejectedValueOnce(new Error("storage full"));

			await expect(snoozeRemindersPrompt(SNOOZED_AT)).resolves.toBeUndefined();
		});
	});
});
