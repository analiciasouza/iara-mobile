import {
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";

import { bindApiAuth } from "./client";
import { registerPushDevice, unregisterPushDevice } from "./push-devices";

const ACCESS_TOKEN = "access-token";
const REGISTRATION = {
	expo_token: "ExponentPushToken[abc123]",
	platform: "ANDROID",
} as const;
const DEVICE_ID = "7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01";
const DEVICE_PATH = `/notifications/devices/${DEVICE_ID}/`;
const REGISTERED_DEVICE = {
	id: DEVICE_ID,
	...REGISTRATION,
	is_active: true,
	created_at: "2026-10-24T12:00:00Z",
	updated_at: "2026-10-24T12:00:00Z",
};

describe("push devices api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;

	beforeEach(() => {
		api = installFakeApi();
		unbindAuth = bindApiAuth({
			getAccessToken: () => ACCESS_TOKEN,
			onUnauthorized: async () => false,
		});
	});

	afterEach(() => {
		unbindAuth();
	});

	describe("registerPushDevice", () => {
		it("sends the Expo token and the platform with the session, and returns the device with its id", async () => {
			api.on("POST", "/notifications/devices/", () => ({
				status: 201,
				body: REGISTERED_DEVICE,
			}));

			const registered = await registerPushDevice(REGISTRATION);

			const [request] = api.requestsTo("POST", "/notifications/devices/");
			expect(request.body).toEqual(REGISTRATION);
			expect(request.authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
			expect(registered).toEqual(REGISTERED_DEVICE);
		});

		it("fails with the backend error when the registration is refused", async () => {
			api.on("POST", "/notifications/devices/", () =>
				errorResponse(400, "VALIDATION", "Token inválido.", {
					expo_token: ["Token inválido."],
				}),
			);

			await expect(registerPushDevice(REGISTRATION)).rejects.toMatchObject({
				code: "VALIDATION",
			});
		});
	});

	describe("unregisterPushDevice", () => {
		it("deletes the registration by its id", async () => {
			api.on("DELETE", DEVICE_PATH, () => ({ status: 204 }));

			await expect(unregisterPushDevice(DEVICE_ID)).resolves.toBeUndefined();

			expect(api.requestsTo("DELETE", DEVICE_PATH)).toHaveLength(1);
		});

		it("fails as unavailable network when there is no connection", async () => {
			api.failNetwork("DELETE", DEVICE_PATH);

			await expect(unregisterPushDevice(DEVICE_ID)).rejects.toMatchObject({
				code: "NETWORK_UNAVAILABLE",
			});
		});
	});
});
