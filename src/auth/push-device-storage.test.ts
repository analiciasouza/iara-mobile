import * as SecureStore from "expo-secure-store";

import {
	clearPushDeviceId,
	readPushDeviceId,
	savePushDeviceId,
} from "./push-device-storage";

const DEVICE_ID = "7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01";

describe("push device storage", () => {
	beforeEach(async () => {
		await clearPushDeviceId();
		jest.mocked(SecureStore.setItemAsync).mockClear();
	});

	it("has no id before the device is registered", async () => {
		await expect(readPushDeviceId()).resolves.toBeNull();
	});

	it("reads back the id it saved", async () => {
		await savePushDeviceId(DEVICE_ID);

		await expect(readPushDeviceId()).resolves.toBe(DEVICE_ID);
	});

	it("keeps the id in the secure store under a key it accepts", async () => {
		await savePushDeviceId(DEVICE_ID);

		const [[key, value]] = jest.mocked(SecureStore.setItemAsync).mock.calls;
		expect(key).toMatch(/^[\w.-]+$/);
		expect(value).toBe(DEVICE_ID);
	});

	it("forgets the id when cleared", async () => {
		await savePushDeviceId(DEVICE_ID);

		await clearPushDeviceId();

		await expect(readPushDeviceId()).resolves.toBeNull();
	});
});
