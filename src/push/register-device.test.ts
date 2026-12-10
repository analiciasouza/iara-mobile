import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { bindApiAuth } from "@/api/client";
import {
	clearPushDeviceId,
	readPushDeviceId,
} from "@/auth/push-device-storage";
import {
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	answerPermissionRequest,
	MOCK_EXPO_PUSH_TOKEN,
	resetNotificationsMock,
	setNotificationPermission,
} from "@/test-support/notifications-mock";

import {
	readNotificationPermission,
	registerDeviceIfPermitted,
	requestPermissionAndRegister,
} from "./register-device";

// No Jest, `expoConfig` é um getter não configurável: o módulo é trocado por um objeto simples,
// para cada teste escolher a configuração.
jest.mock("expo-constants", () => ({
	__esModule: true,
	ExecutionEnvironment:
		jest.requireActual("expo-constants").ExecutionEnvironment,
	default: { expoConfig: null },
}));

type ExpoConfig = NonNullable<typeof Constants.expoConfig>;

const PROJECT_ID = "ae58dad7-180c-47f8-82cb-d74157d4a55f";
const BASE_CONFIG: ExpoConfig = { name: "iara-mobile", slug: "iara-mobile" };
const DEVICES_PATH = "/notifications/devices/";
const DEVICE_ID = "7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01";
const TIMESTAMP = "2026-10-24T12:00:00Z";

function setEasProjectId(projectId: unknown) {
	Constants.expoConfig = { ...BASE_CONFIG, extra: { eas: { projectId } } };
}

function runOn(platform: typeof Platform.OS) {
	jest.replaceProperty(Platform, "OS", platform);
}

describe("register device", () => {
	let api: FakeApi;
	let unbindAuth: () => void;

	function registrations() {
		return api.requestsTo("POST", DEVICES_PATH).map(({ body }) => body);
	}

	beforeEach(async () => {
		resetNotificationsMock();
		await clearPushDeviceId();
		setEasProjectId(PROJECT_ID);
		runOn("ios");
		api = installFakeApi();
		// O backend devolve o registro inteiro, com o `id` que o logout usa.
		api.on("POST", DEVICES_PATH, ({ body }) => ({
			status: 201,
			body: {
				id: DEVICE_ID,
				...(body as object),
				is_active: true,
				created_at: TIMESTAMP,
				updated_at: TIMESTAMP,
			},
		}));
		unbindAuth = bindApiAuth({
			getAccessToken: () => "access-token",
			onUnauthorized: async () => false,
		});
	});

	afterEach(() => {
		unbindAuth();
		jest.restoreAllMocks();
	});

	describe("readNotificationPermission", () => {
		it.each(["granted", "denied", "undetermined"] as const)(
			"returns the %s status the device reports, without asking",
			async (status) => {
				setNotificationPermission(status);

				await expect(readNotificationPermission()).resolves.toBe(status);
				expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
			},
		);
	});

	describe("registerDeviceIfPermitted", () => {
		it("registers the Expo push token of an iPhone, got with the EAS project id", async () => {
			setNotificationPermission("granted");

			await expect(registerDeviceIfPermitted()).resolves.toBe("registered");

			expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
				projectId: PROJECT_ID,
			});
			expect(registrations()).toEqual([
				{ expo_token: MOCK_EXPO_PUSH_TOKEN, platform: "IOS" },
			]);
			expect(Notifications.setNotificationChannelAsync).not.toHaveBeenCalled();
		});

		it("keeps the id of the registration, for the logout to remove the device", async () => {
			setNotificationPermission("granted");

			await registerDeviceIfPermitted();

			await expect(readPushDeviceId()).resolves.toBe(DEVICE_ID);
		});

		it("keeps no id when the device is not registered", async () => {
			setNotificationPermission("denied");

			await registerDeviceIfPermitted();

			await expect(readPushDeviceId()).resolves.toBeNull();
		});

		it("fails without throwing when the id cannot be kept", async () => {
			setNotificationPermission("granted");
			jest
				.mocked(SecureStore.setItemAsync)
				.mockRejectedValueOnce(new Error("secure store unavailable"));

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
			await expect(readPushDeviceId()).resolves.toBeNull();
		});

		it("creates the default Android channel before registering an Android phone", async () => {
			runOn("android");
			setNotificationPermission("granted");

			await expect(registerDeviceIfPermitted()).resolves.toBe("registered");

			expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
				"default",
				expect.objectContaining({ name: "Lembretes" }),
			);
			expect(registrations()).toEqual([
				{ expo_token: MOCK_EXPO_PUSH_TOKEN, platform: "ANDROID" },
			]);
		});

		it.each(["denied", "undetermined"] as const)(
			"does not ask nor register when the permission is %s",
			async (status) => {
				runOn("android");
				setNotificationPermission(status);

				await expect(registerDeviceIfPermitted()).resolves.toBe(
					"not-permitted",
				);

				expect(Notifications.requestPermissionsAsync).not.toHaveBeenCalled();
				// No Android 13, criar o canal abriria o diálogo de permissão.
				expect(
					Notifications.setNotificationChannelAsync,
				).not.toHaveBeenCalled();
				expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
				expect(registrations()).toHaveLength(0);
			},
		);

		it("does nothing on a simulator, which cannot receive push", async () => {
			jest.replaceProperty(Device, "isDevice", false);
			setNotificationPermission("granted");

			await expect(registerDeviceIfPermitted()).resolves.toBe(
				"unsupported-device",
			);

			expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
			expect(registrations()).toHaveLength(0);
		});

		it("does nothing on the web, which has no platform in the API", async () => {
			runOn("web");
			setNotificationPermission("granted");

			await expect(registerDeviceIfPermitted()).resolves.toBe(
				"unsupported-device",
			);
			expect(registrations()).toHaveLength(0);
		});

		it.each([
			["missing", undefined],
			["empty", ""],
			["not a text", 42],
		])(
			"fails without asking for a token when the EAS project id is %s",
			async (_case, projectId) => {
				setEasProjectId(projectId);
				setNotificationPermission("granted");

				await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
				expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
			},
		);

		it("fails without asking for a token when there is no Expo configuration", async () => {
			Constants.expoConfig = null;
			setNotificationPermission("granted");

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
			expect(Notifications.getExpoPushTokenAsync).not.toHaveBeenCalled();
		});

		it("does not throw when the backend refuses the registration", async () => {
			setNotificationPermission("granted");
			api.on("POST", DEVICES_PATH, () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
			await expect(readPushDeviceId()).resolves.toBeNull();
		});

		it("does not throw without network", async () => {
			setNotificationPermission("granted");
			api.failNetwork("POST", DEVICES_PATH);

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
		});

		it("does not throw when the push service gives no token", async () => {
			setNotificationPermission("granted");
			jest
				.mocked(Notifications.getExpoPushTokenAsync)
				.mockRejectedValueOnce(new Error("push service unavailable"));

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
			expect(registrations()).toHaveLength(0);
		});

		it("does not throw when the permission cannot be read", async () => {
			jest
				.mocked(Notifications.getPermissionsAsync)
				.mockRejectedValueOnce(new Error("permissions unavailable"));

			await expect(registerDeviceIfPermitted()).resolves.toBe("failed");
		});

		it("never logs the push token", async () => {
			const consoleSpies = (["log", "info", "warn", "error"] as const).map(
				(method) => jest.spyOn(console, method).mockImplementation(() => {}),
			);
			setNotificationPermission("granted");
			api.failNetwork("POST", DEVICES_PATH);

			await registerDeviceIfPermitted();

			for (const spy of consoleSpies) {
				expect(spy).not.toHaveBeenCalled();
			}
		});
	});

	describe("requestPermissionAndRegister", () => {
		it("asks for the permission and registers the device when it is granted", async () => {
			setNotificationPermission("undetermined");
			answerPermissionRequest("granted");

			await expect(requestPermissionAndRegister()).resolves.toBe("registered");

			expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
			expect(registrations()).toEqual([
				{ expo_token: MOCK_EXPO_PUSH_TOKEN, platform: "IOS" },
			]);
		});

		it("creates the Android channel before the system dialog", async () => {
			runOn("android");
			setNotificationPermission("undetermined");
			answerPermissionRequest("granted");

			await requestPermissionAndRegister();

			const channelOrder = jest.mocked(
				Notifications.setNotificationChannelAsync,
			).mock.invocationCallOrder[0];
			const requestOrder = jest.mocked(Notifications.requestPermissionsAsync)
				.mock.invocationCallOrder[0];
			expect(channelOrder).toBeLessThan(requestOrder);
		});

		it("registers nothing when the person denies the permission", async () => {
			setNotificationPermission("undetermined");
			answerPermissionRequest("denied");

			await expect(requestPermissionAndRegister()).resolves.toBe(
				"not-permitted",
			);
			expect(registrations()).toHaveLength(0);
		});

		it("does not throw when the system dialog fails", async () => {
			jest
				.mocked(Notifications.requestPermissionsAsync)
				.mockRejectedValueOnce(new Error("dialog unavailable"));

			await expect(requestPermissionAndRegister()).resolves.toBe("failed");
			expect(registrations()).toHaveLength(0);
		});

		it("does not throw when the registration fails after the permission is granted", async () => {
			setNotificationPermission("undetermined");
			answerPermissionRequest("granted");
			api.failNetwork("POST", DEVICES_PATH);

			await expect(requestPermissionAndRegister()).resolves.toBe("failed");
		});
	});
});
