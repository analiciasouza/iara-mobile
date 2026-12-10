import * as SecureStore from "expo-secure-store";

import { clearTokenPair, readTokenPair, saveTokenPair } from "./token-storage";

const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const RENEWED_TOKEN_PAIR = { access: "new-access", refresh: "new-refresh" };

const writeToSecureStore = jest.mocked(SecureStore.setItemAsync);

function secureStoreKeys() {
	return writeToSecureStore.mock.calls.map(([key]) => key);
}

describe("token storage", () => {
	beforeEach(async () => {
		await clearTokenPair();
		writeToSecureStore.mockClear();
	});

	it("has no token pair before anyone signs in", async () => {
		await expect(readTokenPair()).resolves.toBeNull();
	});

	it("reads back the pair it saved", async () => {
		await saveTokenPair(TOKEN_PAIR);

		await expect(readTokenPair()).resolves.toEqual(TOKEN_PAIR);
	});

	it("keeps each token in the secure store under a key of its own", async () => {
		await saveTokenPair(TOKEN_PAIR);

		const [accessKey, refreshKey] = secureStoreKeys();
		expect(secureStoreKeys()).toHaveLength(2);
		expect(accessKey).not.toBe(refreshKey);
		await expect(SecureStore.getItemAsync(accessKey)).resolves.toBe(
			TOKEN_PAIR.access,
		);
		await expect(SecureStore.getItemAsync(refreshKey)).resolves.toBe(
			TOKEN_PAIR.refresh,
		);
	});

	it("uses only keys the secure store accepts", async () => {
		await saveTokenPair(TOKEN_PAIR);

		for (const key of secureStoreKeys()) {
			expect(key).toMatch(/^[\w.-]+$/);
		}
	});

	it("replaces the whole pair when a new one is saved", async () => {
		await saveTokenPair(TOKEN_PAIR);

		await saveTokenPair(RENEWED_TOKEN_PAIR);

		await expect(readTokenPair()).resolves.toEqual(RENEWED_TOKEN_PAIR);
	});

	it("has no pair after it is cleared", async () => {
		await saveTokenPair(TOKEN_PAIR);

		await clearTokenPair();

		await expect(readTokenPair()).resolves.toBeNull();
	});

	it.each([
		{ missing: "access", surviving: 1 },
		{ missing: "refresh", surviving: 0 },
	])(
		"counts as no session when the $missing token is missing",
		async ({ surviving }) => {
			await saveTokenPair(TOKEN_PAIR);
			const keys = secureStoreKeys();
			const missingKey = keys.find((_key, index) => index !== surviving);

			await SecureStore.deleteItemAsync(String(missingKey));

			await expect(readTokenPair()).resolves.toBeNull();
		},
	);
});
