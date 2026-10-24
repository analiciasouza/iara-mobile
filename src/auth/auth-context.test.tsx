import { act, renderHook, waitFor } from "@testing-library/react-native";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "@/api/client";
import { queryKeys } from "@/api/query-keys";
import { clearPersistedCache, queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import { AuthProvider, type SignInOutcome, useAuth } from "./auth-context";
import {
	clearPushDeviceId,
	readPushDeviceId,
	savePushDeviceId,
} from "./push-device-storage";
import { clearTokenPair, readTokenPair, saveTokenPair } from "./token-storage";

const CREDENTIALS = { email: "ana@escola.br", password: "Senha@123" };
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: CREDENTIALS.email,
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const ADMIN = { ...TEACHER, role: "ADMIN" };
const LESSON_PLANS = { count: 0, next: null, previous: null, results: [] };
const PUSH_DEVICE_ID = "7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01";
const PUSH_DEVICE_PATH = `/notifications/devices/${PUSH_DEVICE_ID}/`;

function renderAuth() {
	return renderHook(() => useAuth(), { wrapper: AuthProvider });
}

async function renderAuthOnceRestored() {
	const rendered = await renderAuth();
	await waitFor(() =>
		expect(rendered.result.current.status).not.toBe("restoring"),
	);
	return rendered;
}

describe("auth context", () => {
	let api: FakeApi;

	function logoutRequests() {
		return api.requestsTo("POST", "/auth/logout/");
	}

	beforeEach(() => {
		api = installFakeApi();
		api.on("POST", "/auth/token/", () => ({
			status: 200,
			body: { ...CREDENTIALS, ...TOKEN_PAIR },
		}));
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		api.on("POST", "/auth/logout/", () => ({ status: 204 }));
	});

	afterEach(async () => {
		await clearPersistedCache();
		await clearTokenPair();
		await clearPushDeviceId();
	});

	it("refuses to be used outside the provider", async () => {
		const consoleError = jest
			.spyOn(console, "error")
			.mockImplementation(() => {});

		await expect(renderHook(() => useAuth())).rejects.toThrow(
			"useAuth must be used inside AuthProvider",
		);

		consoleError.mockRestore();
	});

	describe("restoring the session when the app opens", () => {
		it("does not know the session while the secure store is being read", async () => {
			const storedAccess = deferred<string | null>();
			jest
				.mocked(SecureStore.getItemAsync)
				.mockReturnValueOnce(storedAccess.promise);

			const { result } = await renderAuth();

			expect(result.current.status).toBe("restoring");
			await act(async () => storedAccess.resolve(null));
			expect(result.current.status).toBe("signed-out");
		});

		it("is signed in when the device has a token pair", async () => {
			await saveTokenPair(TOKEN_PAIR);

			const { result } = await renderAuthOnceRestored();

			expect(result.current.status).toBe("signed-in");
		});

		it("is signed out when the device has no token pair", async () => {
			const { result } = await renderAuthOnceRestored();

			expect(result.current.status).toBe("signed-out");
		});

		it("is signed out when the secure store cannot be read", async () => {
			jest
				.mocked(SecureStore.getItemAsync)
				.mockRejectedValueOnce(new Error("keystore unavailable"));

			const { result } = await renderAuthOnceRestored();

			expect(result.current.status).toBe("signed-out");
		});

		it("restores without calling the network, so the app opens offline", async () => {
			await saveTokenPair(TOKEN_PAIR);

			await renderAuthOnceRestored();

			expect(globalThis.fetch).not.toHaveBeenCalled();
		});

		it("ignores the stored session if the provider is gone before the read ends", async () => {
			const storedAccess = deferred<string | null>();
			jest
				.mocked(SecureStore.getItemAsync)
				.mockReturnValueOnce(storedAccess.promise);
			const { result, unmount } = await renderAuth();

			await unmount();
			await act(async () => storedAccess.resolve(TOKEN_PAIR.access));

			expect(result.current.status).toBe("restoring");
		});
	});

	describe("signIn", () => {
		async function signIn() {
			const rendered = await renderAuthOnceRestored();
			let outcome: SignInOutcome | undefined;
			let failure: unknown;
			await act(async () => {
				try {
					outcome = await rendered.result.current.signIn(CREDENTIALS);
				} catch (error) {
					failure = error;
				}
			});
			return { ...rendered, outcome, failure };
		}

		it("asks for the tokens, saves the pair and opens the session", async () => {
			const { result, outcome } = await signIn();

			expect(outcome).toBe("signed-in");
			expect(result.current.status).toBe("signed-in");
			expect(api.requestsTo("POST", "/auth/token/")[0].body).toEqual(
				CREDENTIALS,
			);
			await expect(readTokenPair()).resolves.toEqual(TOKEN_PAIR);
		});

		it("asks who signed in with the new access token and keeps the answer in the query cache", async () => {
			await signIn();

			expect(api.requestsTo("GET", "/auth/me/")[0].authorization).toBe(
				`Bearer ${TOKEN_PAIR.access}`,
			);
			expect(queryClient.getQueryData(queryKeys.me)).toEqual(TEACHER);
		});

		it("stays signed out and saves nothing when the credentials are refused", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);

			const { result, failure } = await signIn();

			expect(failure).toMatchObject({ code: "UNAUTHENTICATED" });
			expect(result.current.status).toBe("signed-out");
			expect(api.requestsTo("GET", "/auth/me/")).toHaveLength(0);
			expect(api.requestsTo("POST", "/auth/token/refresh/")).toHaveLength(0);
			await expect(readTokenPair()).resolves.toBeNull();
		});

		describe("administrator", () => {
			beforeEach(() => {
				api.on("GET", "/auth/me/", () => ({ status: 200, body: ADMIN }));
			});

			it("does not let an administrator in", async () => {
				const { result, outcome } = await signIn();

				expect(outcome).toBe("admin-not-allowed");
				expect(result.current.status).toBe("signed-out");
				expect(queryClient.getQueryData(queryKeys.me)).toBeUndefined();
			});

			it("throws the administrator's tokens away and asks the backend to invalidate the refresh", async () => {
				await signIn();

				expect(logoutRequests().map(({ body }) => body)).toEqual([
					{ refresh: TOKEN_PAIR.refresh },
				]);
				await expect(readTokenPair()).resolves.toBeNull();
			});

			it("throws the tokens away even if the backend cannot invalidate the refresh", async () => {
				api.failNetwork("POST", "/auth/logout/");

				const { outcome } = await signIn();

				expect(outcome).toBe("admin-not-allowed");
				await expect(readTokenPair()).resolves.toBeNull();
			});
		});

		it("gives up the new session when it cannot find out who signed in", async () => {
			api.failNetwork("GET", "/auth/me/");

			const { result, failure } = await signIn();

			expect(failure).toMatchObject({ code: "NETWORK_UNAVAILABLE" });
			expect(result.current.status).toBe("signed-out");
			expect(logoutRequests()).toHaveLength(1);
			await expect(readTokenPair()).resolves.toBeNull();
		});
	});

	describe("signOut", () => {
		async function signOutOfStoredSession() {
			await saveTokenPair(TOKEN_PAIR);
			queryClient.setQueryData(queryKeys.me, TEACHER);
			const rendered = await renderAuthOnceRestored();
			await act(() => rendered.result.current.signOut());
			return rendered;
		}

		it("asks the backend to invalidate the refresh token", async () => {
			await signOutOfStoredSession();

			expect(logoutRequests().map(({ body }) => body)).toEqual([
				{ refresh: TOKEN_PAIR.refresh },
			]);
		});

		it("clears the tokens and the query cache and closes the session", async () => {
			const { result } = await signOutOfStoredSession();

			expect(result.current.status).toBe("signed-out");
			await expect(readTokenPair()).resolves.toBeNull();
			expect(queryClient.getQueryData(queryKeys.me)).toBeUndefined();
		});

		it.each([
			{
				situation: "there is no network",
				prepare: () => api.failNetwork("POST", "/auth/logout/"),
			},
			{
				situation: "the backend answers with an error",
				prepare: () =>
					api.on("POST", "/auth/logout/", () =>
						errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
					),
			},
		])("signs out all the same when $situation", async ({ prepare }) => {
			prepare();

			const { result } = await signOutOfStoredSession();

			expect(result.current.status).toBe("signed-out");
			await expect(readTokenPair()).resolves.toBeNull();
		});

		it("signs out without calling the backend when the device has no refresh token", async () => {
			const { result } = await renderAuthOnceRestored();

			await act(() => result.current.signOut());

			expect(logoutRequests()).toHaveLength(0);
			expect(result.current.status).toBe("signed-out");
		});

		describe("push registration", () => {
			function unregisterRequests() {
				return api.requestsTo("DELETE", PUSH_DEVICE_PATH);
			}

			beforeEach(async () => {
				await savePushDeviceId(PUSH_DEVICE_ID);
				api.on("DELETE", PUSH_DEVICE_PATH, () => ({ status: 204 }));
			});

			it("removes the device from the push registrations with the session, before invalidating the refresh", async () => {
				await signOutOfStoredSession();

				const [unregister] = unregisterRequests();
				expect(unregister.authorization).toBe(`Bearer ${TOKEN_PAIR.access}`);
				const requestOrder = jest
					.mocked(globalThis.fetch)
					.mock.calls.map(([url, init]) => `${init?.method} ${String(url)}`);
				expect(
					requestOrder.findIndex((request) =>
						request.includes(PUSH_DEVICE_PATH),
					),
				).toBeLessThan(
					requestOrder.findIndex((request) =>
						request.includes("/auth/logout/"),
					),
				);
			});

			it("forgets the id of the push registration", async () => {
				await signOutOfStoredSession();

				await expect(readPushDeviceId()).resolves.toBeNull();
			});

			it("signs out without removing anything when the device has no push registration id", async () => {
				await clearPushDeviceId();

				const { result } = await signOutOfStoredSession();

				expect(unregisterRequests()).toHaveLength(0);
				expect(logoutRequests()).toHaveLength(1);
				expect(result.current.status).toBe("signed-out");
			});

			it.each([
				{
					situation: "there is no network",
					prepare: () => api.failNetwork("DELETE", PUSH_DEVICE_PATH),
				},
				{
					situation: "the backend answers with an error",
					prepare: () =>
						api.on("DELETE", PUSH_DEVICE_PATH, () =>
							errorResponse(404, "NOT_FOUND", "Aparelho não encontrado."),
						),
				},
			])(
				"signs out all the same when removing the device fails because $situation",
				async ({ prepare }) => {
					prepare();

					const { result } = await signOutOfStoredSession();

					expect(unregisterRequests()).toHaveLength(1);
					expect(logoutRequests()).toHaveLength(1);
					expect(result.current.status).toBe("signed-out");
					await expect(readTokenPair()).resolves.toBeNull();
					await expect(readPushDeviceId()).resolves.toBeNull();
				},
			);

			it("signs out all the same when the id cannot be read from the device", async () => {
				await saveTokenPair(TOKEN_PAIR);
				const { result } = await renderAuthOnceRestored();
				// A primeira leitura do logout é a do id do registro de push.
				jest
					.mocked(SecureStore.getItemAsync)
					.mockRejectedValueOnce(new Error("keystore unavailable"));

				await act(() => result.current.signOut());

				expect(unregisterRequests()).toHaveLength(0);
				expect(logoutRequests()).toHaveLength(1);
				expect(result.current.status).toBe("signed-out");
			});
		});

		it("stays signed in when the tokens cannot be removed from the device", async () => {
			await saveTokenPair(TOKEN_PAIR);
			const { result } = await renderAuthOnceRestored();
			jest
				.mocked(SecureStore.deleteItemAsync)
				.mockRejectedValueOnce(new Error("keystore unavailable"));

			let failure: unknown;
			await act(async () => {
				failure = await result.current.signOut().catch((error) => error);
			});

			expect(failure).toEqual(new Error("keystore unavailable"));
			expect(result.current.status).toBe("signed-in");
		});
	});

	describe("session that expires while the app is open", () => {
		it("closes the session when the backend refuses the refresh", async () => {
			await saveTokenPair(TOKEN_PAIR);
			api.on("GET", "/lesson-plans/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Token expirado."),
			);
			api.on("POST", "/auth/token/refresh/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Refresh inválido."),
			);
			const { result } = await renderAuthOnceRestored();

			await act(async () => {
				await apiRequest("get", "/lesson-plans/").catch(() => undefined);
			});

			expect(result.current.status).toBe("signed-out");
			await expect(readTokenPair()).resolves.toBeNull();
		});

		it("keeps the session when the refresh works", async () => {
			await saveTokenPair(TOKEN_PAIR);
			const renewedPair = { access: "new-access", refresh: "new-refresh" };
			api.on(
				"GET",
				"/lesson-plans/",
				({ authorization }): FakeApiResponse =>
					authorization === `Bearer ${TOKEN_PAIR.access}`
						? errorResponse(401, "UNAUTHENTICATED", "Token expirado.")
						: { status: 200, body: LESSON_PLANS },
			);
			api.on("POST", "/auth/token/refresh/", () => ({
				status: 200,
				body: renewedPair,
			}));
			const { result } = await renderAuthOnceRestored();

			await act(async () => {
				await apiRequest("get", "/lesson-plans/");
			});

			expect(result.current.status).toBe("signed-in");
			await expect(readTokenPair()).resolves.toEqual(renewedPair);
		});

		it("stops answering for the session once the provider is gone", async () => {
			await saveTokenPair(TOKEN_PAIR);
			api.on("GET", "/lesson-plans/", () => ({
				status: 200,
				body: LESSON_PLANS,
			}));
			const { unmount } = await renderAuthOnceRestored();

			await unmount();
			await apiRequest("get", "/lesson-plans/");

			expect(
				api.requestsTo("GET", "/lesson-plans/")[0].authorization,
			).toBeUndefined();
		});
	});
});
