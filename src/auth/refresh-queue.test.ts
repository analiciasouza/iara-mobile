import {
	persistQueryClientRestore,
	persistQueryClientSave,
} from "@tanstack/react-query-persist-client";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "@/api/client";
import { queryKeys } from "@/api/query-keys";
import {
	clearPersistedCache,
	queryClient,
	queryPersistOptions,
} from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiRequest,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import { readPushDeviceId, savePushDeviceId } from "./push-device-storage";
import { bindSessionToApi, discardLocalSession } from "./refresh-queue";
import { clearTokenPair, readTokenPair, saveTokenPair } from "./token-storage";

const EXPIRED_PAIR = { access: "expired-access", refresh: "first-refresh" };
const RENEWED_PAIR = { access: "renewed-access", refresh: "second-refresh" };
const LATER_PAIR = { access: "later-access", refresh: "third-refresh" };
const LESSON_PLANS = { count: 0, next: null, previous: null, results: [] };
const CONCURRENT_REQUESTS = 5;

const FLUSH_TURNS = 50;

async function flushPromises() {
	for (let turn = 0; turn < FLUSH_TURNS; turn += 1) {
		await Promise.resolve();
	}
}

async function waitForRequests(isReady: () => boolean) {
	for (let attempt = 0; attempt < FLUSH_TURNS && !isReady(); attempt += 1) {
		await flushPromises();
	}
	if (!isReady()) {
		throw new Error("the expected requests were never sent");
	}
}

function bearer(access: string) {
	return `Bearer ${access}`;
}

// O backend de mentira só aceita o access que não venceu.
function answerLessonPlans(expiredAccess: string) {
	return ({ authorization }: FakeApiRequest): FakeApiResponse =>
		authorization === bearer(expiredAccess)
			? errorResponse(401, "UNAUTHENTICATED", "Token expirado.")
			: { status: 200, body: LESSON_PLANS };
}

function listLessonPlans() {
	return apiRequest("get", "/lesson-plans/");
}

describe("refresh queue", () => {
	let api: FakeApi;
	let unbindSession: () => void;
	const onSessionExpired = jest.fn();

	function refreshRequests() {
		return api.requestsTo("POST", "/auth/token/refresh/");
	}

	function lessonPlanRequests() {
		return api.requestsTo("GET", "/lesson-plans/");
	}

	beforeEach(async () => {
		api = installFakeApi();
		api.on("GET", "/lesson-plans/", answerLessonPlans(EXPIRED_PAIR.access));
		api.on("POST", "/auth/token/refresh/", () => ({
			status: 200,
			body: RENEWED_PAIR,
		}));
		onSessionExpired.mockClear();
		await saveTokenPair(EXPIRED_PAIR);
		unbindSession = bindSessionToApi(onSessionExpired);
	});

	afterEach(async () => {
		unbindSession();
		await clearPersistedCache();
		await clearTokenPair();
	});

	describe("access token", () => {
		it("sends the stored access token as Bearer", async () => {
			await saveTokenPair(RENEWED_PAIR);

			await listLessonPlans();

			expect(lessonPlanRequests()[0].authorization).toBe(
				bearer(RENEWED_PAIR.access),
			);
		});

		it("sends no Bearer when there is no session on the device", async () => {
			await clearTokenPair();

			await listLessonPlans();

			expect(lessonPlanRequests()[0].authorization).toBeUndefined();
		});

		it("stops sending the Bearer once the binding is undone", async () => {
			await saveTokenPair(RENEWED_PAIR);

			unbindSession();
			await listLessonPlans();

			expect(lessonPlanRequests()[0].authorization).toBeUndefined();
		});
	});

	describe("refresh on 401", () => {
		it("renews the session and replays the request with the new access token", async () => {
			const response = await listLessonPlans();

			expect(response).toEqual(LESSON_PLANS);
			expect(refreshRequests()).toHaveLength(1);
			expect(refreshRequests()[0].body).toEqual({
				refresh: EXPIRED_PAIR.refresh,
			});
			expect(
				lessonPlanRequests().map(({ authorization }) => authorization),
			).toEqual([bearer(EXPIRED_PAIR.access), bearer(RENEWED_PAIR.access)]);
		});

		it("saves the rotated pair, refresh token included", async () => {
			await listLessonPlans();

			await expect(readTokenPair()).resolves.toEqual(RENEWED_PAIR);
		});

		it("makes a single refresh for several concurrent 401s and replays them all", async () => {
			const responses = await Promise.all(
				Array.from({ length: CONCURRENT_REQUESTS }, listLessonPlans),
			);

			expect(refreshRequests()).toHaveLength(1);
			expect(responses).toEqual(
				Array.from({ length: CONCURRENT_REQUESTS }, () => LESSON_PLANS),
			);
			const replayed = lessonPlanRequests().filter(
				({ authorization }) => authorization === bearer(RENEWED_PAIR.access),
			);
			expect(replayed).toHaveLength(CONCURRENT_REQUESTS);
			expect(onSessionExpired).not.toHaveBeenCalled();
		});

		it("makes a single refresh when the 401s arrive while it is still in progress", async () => {
			const refreshGate = deferred<FakeApiResponse>();
			api.on("POST", "/auth/token/refresh/", () => refreshGate.promise);
			const firstBatch = [listLessonPlans(), listLessonPlans()];
			await waitForRequests(() => refreshRequests().length === 1);

			const lateRequest = listLessonPlans();
			refreshGate.resolve({ status: 200, body: RENEWED_PAIR });
			const responses = await Promise.all([...firstBatch, lateRequest]);

			expect(responses).toEqual([LESSON_PLANS, LESSON_PLANS, LESSON_PLANS]);
			expect(refreshRequests()).toHaveLength(1);
		});

		it("holds a request born during the refresh and sends it with the new token", async () => {
			const refreshGate = deferred<FakeApiResponse>();
			api.on("POST", "/auth/token/refresh/", () => refreshGate.promise);
			const expiredRequest = listLessonPlans();
			await waitForRequests(() => refreshRequests().length === 1);
			const requestsBeforeNewCall = lessonPlanRequests().length;

			const heldRequest = listLessonPlans();
			await flushPromises();
			const requestsWhileHeld = lessonPlanRequests().length;
			refreshGate.resolve({ status: 200, body: RENEWED_PAIR });
			await Promise.all([expiredRequest, heldRequest]);

			expect(requestsWhileHeld).toBe(requestsBeforeNewCall);
			// Nenhuma chamada além da primeira saiu com o token vencido.
			expect(
				lessonPlanRequests().filter(
					({ authorization }) => authorization === bearer(EXPIRED_PAIR.access),
				),
			).toHaveLength(1);
		});

		it("starts a new refresh for a 401 that comes after the previous one finished", async () => {
			await listLessonPlans();
			api.on("GET", "/lesson-plans/", answerLessonPlans(RENEWED_PAIR.access));
			api.on("POST", "/auth/token/refresh/", () => ({
				status: 200,
				body: LATER_PAIR,
			}));

			await listLessonPlans();

			expect(refreshRequests().map(({ body }) => body)).toEqual([
				{ refresh: EXPIRED_PAIR.refresh },
				{ refresh: RENEWED_PAIR.refresh },
			]);
			await expect(readTokenPair()).resolves.toEqual(LATER_PAIR);
		});
	});

	describe("refresh refused", () => {
		beforeEach(() => {
			api.on("POST", "/auth/token/refresh/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Refresh inválido."),
			);
		});

		it("clears the tokens and tells the app the session expired, once", async () => {
			const results = await Promise.allSettled(
				Array.from({ length: CONCURRENT_REQUESTS }, listLessonPlans),
			);

			expect(results.map(({ status }) => status)).toEqual(
				Array.from({ length: CONCURRENT_REQUESTS }, () => "rejected"),
			);
			expect(refreshRequests()).toHaveLength(1);
			expect(onSessionExpired).toHaveBeenCalledTimes(1);
			await expect(readTokenPair()).resolves.toBeNull();
		});

		it("hands the original 401 to whoever made the request", async () => {
			await expect(listLessonPlans()).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
				status: 401,
			});
		});

		it("clears the query cache in memory and on the device", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			await persistQueryClientSave({ queryClient, ...queryPersistOptions });

			await listLessonPlans().catch(() => undefined);

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
			// Reabrir o app lê o que ficou gravado no aparelho: não pode voltar nada.
			await persistQueryClientRestore({ queryClient, ...queryPersistOptions });
			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
		});

		it("clears everything before telling the app", async () => {
			let pairWhenNotified: unknown = "not notified";
			onSessionExpired.mockImplementationOnce(() => {
				pairWhenNotified = readTokenPair();
			});

			await listLessonPlans().catch(() => undefined);

			await expect(pairWhenNotified).resolves.toBeNull();
		});
	});

	describe("refresh that could not be answered", () => {
		it("keeps the session when the refresh fails for lack of network", async () => {
			api.failNetwork("POST", "/auth/token/refresh/");

			await expect(listLessonPlans()).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
			});

			expect(onSessionExpired).not.toHaveBeenCalled();
			await expect(readTokenPair()).resolves.toEqual(EXPIRED_PAIR);
		});

		it("keeps the session when the backend fails during the refresh", async () => {
			api.on("POST", "/auth/token/refresh/", () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);

			await expect(listLessonPlans()).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
			});

			expect(onSessionExpired).not.toHaveBeenCalled();
			await expect(readTokenPair()).resolves.toEqual(EXPIRED_PAIR);
		});

		it("does not ask for a refresh when the session was removed while the request was out", async () => {
			api.on("GET", "/lesson-plans/", async () => {
				await clearTokenPair();
				return errorResponse(401, "UNAUTHENTICATED", "Token expirado.");
			});

			await expect(listLessonPlans()).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
			});

			expect(refreshRequests()).toHaveLength(0);
			expect(onSessionExpired).not.toHaveBeenCalled();
		});

		it("does not sign anyone out when the secure store cannot be read", async () => {
			const keystoreFailure = new Error("keystore unavailable");
			// As duas primeiras leituras montam a requisição; as duas seguintes são as da renovação.
			jest
				.mocked(SecureStore.getItemAsync)
				.mockResolvedValueOnce(EXPIRED_PAIR.access)
				.mockResolvedValueOnce(EXPIRED_PAIR.refresh)
				.mockRejectedValueOnce(keystoreFailure)
				.mockRejectedValueOnce(keystoreFailure);

			await expect(listLessonPlans()).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
			});

			expect(refreshRequests()).toHaveLength(0);
			expect(onSessionExpired).not.toHaveBeenCalled();
			await expect(readTokenPair()).resolves.toEqual(EXPIRED_PAIR);
		});
	});

	describe("discardLocalSession", () => {
		it("removes the tokens and the query cache", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);

			await discardLocalSession();

			await expect(readTokenPair()).resolves.toBeNull();
			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
		});

		it("forgets the id of the push registration, which belongs to the session", async () => {
			await savePushDeviceId("7d2b8f0e-1c4a-4f7e-9a3b-5e6d7c8b9a01");

			await discardLocalSession();

			await expect(readPushDeviceId()).resolves.toBeNull();
		});
	});
});
