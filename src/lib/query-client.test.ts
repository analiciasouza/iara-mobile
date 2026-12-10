import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo, {
	type NetInfoState,
	NetInfoStateType,
} from "@react-native-community/netinfo";
import {
	focusManager,
	MutationObserver,
	onlineManager,
	QueryObserver,
} from "@tanstack/react-query";
import {
	persistQueryClientRestore,
	persistQueryClientSave,
} from "@tanstack/react-query-persist-client";

import { AppState, type AppStateStatus } from "react-native";

import { ApiError, type ApiErrorCode } from "@/api/client";
import { queryKeys } from "@/api/query-keys";

import {
	clearPersistedCache,
	MAX_QUERY_RETRIES,
	PERSISTED_CACHE_MAX_AGE_MS,
	QUERY_GC_TIME_MS,
	QUERY_STALE_TIME_MS,
	queryClient,
	queryPersistOptions,
} from "./query-client";

const LESSON_PLANS = { count: 1, results: [{ id: "plan-1" }] };
const FIRST_TEST_START = new Date("2026-10-06T12:00:00Z").getTime();
const GAP_BETWEEN_TESTS_MS = 2 * PERSISTED_CACHE_MAX_AGE_MS;
const NO_RETRY_DELAY = 0;
const PERSISTER_THROTTLE_MS = 1000;

const CONNECTED: NetInfoState = {
	type: NetInfoStateType.other,
	isConnected: true,
	isInternetReachable: true,
	details: { isConnectionExpensive: false },
};
const DISCONNECTED: NetInfoState = {
	type: NetInfoStateType.none,
	isConnected: false,
	isInternetReachable: false,
	details: null,
};
const UNKNOWN: NetInfoState = {
	type: NetInfoStateType.unknown,
	isConnected: null,
	isInternetReachable: null,
	details: null,
};
// Conectado à rede local, mas sem saída para a internet: é o caso da API rodando na máquina de desenvolvimento.
const CONNECTED_WITHOUT_INTERNET: NetInfoState = {
	...CONNECTED,
	isInternetReachable: false,
};

// O módulo se inscreve no NetInfo ao ser importado; o teste fala pelo aparelho chamando essa inscrição.
const [[reportNetworkState]] = jest.mocked(NetInfo.addEventListener).mock.calls;

// O módulo também se inscreve no `AppState`, e refaz a inscrição sempre que o query client volta a ser
// montado: quem vale é a última.
function latestAppStateSubscription() {
	const { calls, results } = jest.mocked(AppState.addEventListener).mock;
	const call = calls.at(-1);
	const result = results.at(-1);
	if (!call || !result) {
		throw new Error("the query client is not listening to the app state");
	}
	const [eventName, listener] = call;
	return { eventName, listener, subscription: result.value };
}

function reportAppState(appState: AppStateStatus) {
	latestAppStateSubscription().listener(appState);
}

const POLLING_INTERVAL_MS = 3000;

const WAIT_STEP_MS = 5;
const WAIT_LIMIT_MS = 1000;

// Espera o resultado de uma busca sem depender de tela: repete a checagem até ela passar ou o prazo acabar.
async function waitFor(check: () => void) {
	const deadline = Date.now() + WAIT_LIMIT_MS;
	while (Date.now() < deadline) {
		try {
			check();
			return;
		} catch {
			await new Promise((resolve) => setTimeout(resolve, WAIT_STEP_MS));
		}
	}
	check();
}

let stopWatching: () => void = () => {};

// Faz o papel de uma tela aberta mostrando a lista de planos.
function watchLessonPlans(queryFn: () => Promise<typeof LESSON_PLANS>) {
	const observer = new QueryObserver(queryClient, {
		queryKey: queryKeys.lessonPlans,
		queryFn,
		staleTime: 0,
	});
	stopWatching = observer.subscribe(() => {});
	return observer;
}

function apiError(code: ApiErrorCode) {
	return new ApiError({ code, request: "GET /lesson-plans/" });
}

async function countAttempts(error: Error) {
	const queryFn = jest.fn(async () => {
		throw error;
	});
	await expect(
		queryClient.fetchQuery({
			queryKey: queryKeys.lessonPlans,
			queryFn,
			retryDelay: NO_RETRY_DELAY,
		}),
	).rejects.toBe(error);
	return queryFn.mock.calls.length;
}

// O persister grava no máximo uma vez por intervalo (padrão da biblioteca): o teste adianta o relógio falso
// em vez de esperar o intervalo de verdade.
async function saveCache() {
	const saving = persistQueryClientSave({
		queryClient,
		...queryPersistOptions,
	});
	await jest.advanceTimersByTimeAsync(PERSISTER_THROTTLE_MS);
	await saving;
}

// O persister é único no módulo e lembra a hora da última gravação. Por isso o relógio falso de cada teste
// começa depois do fim do teste anterior: voltar no tempo deixaria a gravação seguinte esperando.
let nextTestStart = FIRST_TEST_START;

function useFakeClock() {
	jest.useFakeTimers({ now: nextTestStart });
	nextTestStart += GAP_BETWEEN_TESTS_MS;
}

function restoreCache() {
	return persistQueryClientRestore({ queryClient, ...queryPersistOptions });
}

describe("query client", () => {
	beforeEach(async () => {
		queryClient.clear();
		await AsyncStorage.clear();
	});

	afterEach(() => {
		jest.useRealTimers();
		reportNetworkState(CONNECTED);
		queryClient.clear();
	});

	describe("cache times", () => {
		it("applies the named times to every query", () => {
			expect(queryClient.getDefaultOptions().queries).toMatchObject({
				staleTime: QUERY_STALE_TIME_MS,
				gcTime: QUERY_GC_TIME_MS,
			});
		});

		it("keeps a query fresh for a while, so going back to a screen does not refetch", () => {
			expect(QUERY_STALE_TIME_MS).toBeGreaterThan(0);
		});

		it("keeps queries in memory at least as long as the persisted cache lives", () => {
			expect(QUERY_GC_TIME_MS).toBeGreaterThanOrEqual(
				PERSISTED_CACHE_MAX_AGE_MS,
			);
		});
	});

	describe("retry", () => {
		it.each(["NETWORK_UNAVAILABLE", "INTERNAL_ERROR"] as const)(
			"retries a query that failed with %s up to the limit",
			async (code) => {
				const attempts = await countAttempts(apiError(code));

				expect(attempts).toBe(1 + MAX_QUERY_RETRIES);
			},
		);

		it.each([
			"VALIDATION",
			"UNAUTHENTICATED",
			"FORBIDDEN",
			"NOT_FOUND",
			"RATE_LIMITED",
			"UNEXPECTED_RESPONSE",
		] as const)("does not retry a query that failed with %s", async (code) => {
			const attempts = await countAttempts(apiError(code));

			expect(attempts).toBe(1);
		});

		it("does not retry an error that did not come from the api client", async () => {
			const attempts = await countAttempts(new Error("bug in the query"));

			expect(attempts).toBe(1);
		});
	});

	describe("network state", () => {
		// É o que o provider do layout raiz faz ao montar: o query client passa a ouvir a volta da rede.
		beforeEach(() => {
			queryClient.mount();
		});

		afterEach(async () => {
			stopWatching();
			// Uma busca pausada por falta de rede ainda está em andamento: é encerrada antes de o cache ser
			// limpo, senão ela deixa um temporizador de descarte pendurado e o Jest não termina.
			await queryClient.cancelQueries();
			queryClient.unmount();
		});

		it("listens to the network state of the device exactly once", () => {
			expect(NetInfo.addEventListener).toHaveBeenCalledTimes(1);
		});

		it("holds a query without network and keeps the cached data readable", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			reportNetworkState(DISCONNECTED);
			const queryFn = jest.fn(async () => LESSON_PLANS);

			const observer = watchLessonPlans(queryFn);

			expect(onlineManager.isOnline()).toBe(false);
			expect(queryFn).not.toHaveBeenCalled();
			expect(observer.getCurrentResult()).toMatchObject({
				fetchStatus: "paused",
				data: LESSON_PLANS,
			});
		});

		it("runs the held query when the network comes back", async () => {
			reportNetworkState(DISCONNECTED);
			const queryFn = jest.fn(async () => LESSON_PLANS);
			const observer = watchLessonPlans(queryFn);
			expect(queryFn).not.toHaveBeenCalled();

			reportNetworkState(CONNECTED);

			expect(onlineManager.isOnline()).toBe(true);
			await waitFor(() =>
				expect(observer.getCurrentResult().data).toEqual(LESSON_PLANS),
			);
			expect(queryFn).toHaveBeenCalledTimes(1);
		});

		it("refetches the stale data on screen when the network comes back", async () => {
			const queryFn = jest.fn(async () => LESSON_PLANS);
			const observer = watchLessonPlans(queryFn);
			await waitFor(() =>
				expect(observer.getCurrentResult().isSuccess).toBe(true),
			);
			expect(queryFn).toHaveBeenCalledTimes(1);

			reportNetworkState(DISCONNECTED);
			reportNetworkState(CONNECTED);

			await waitFor(() => expect(queryFn).toHaveBeenCalledTimes(2));
		});

		it("treats an unknown network state as online, so requests are not held", async () => {
			reportNetworkState(DISCONNECTED);
			const queryFn = jest.fn(async () => LESSON_PLANS);

			reportNetworkState(UNKNOWN);
			const observer = watchLessonPlans(queryFn);

			expect(onlineManager.isOnline()).toBe(true);
			await waitFor(() =>
				expect(observer.getCurrentResult().data).toEqual(LESSON_PLANS),
			);
		});

		it("stays online on a network without internet access, where a local API still answers", () => {
			reportNetworkState(DISCONNECTED);

			reportNetworkState(CONNECTED_WITHOUT_INTERNET);

			expect(onlineManager.isOnline()).toBe(true);
		});
	});

	describe("app focus", () => {
		beforeEach(() => {
			queryClient.mount();
		});

		afterEach(async () => {
			stopWatching();
			await queryClient.cancelQueries();
			queryClient.unmount();
			focusManager.setFocused(undefined);
		});

		it("listens to the changes of the app state", () => {
			expect(latestAppStateSubscription().eventName).toBe("change");
		});

		it.each(["background", "inactive"] as const)(
			"loses the focus when the app goes to %s",
			(appState) => {
				reportAppState(appState);

				expect(focusManager.isFocused()).toBe(false);
			},
		);

		it("gets the focus back when the app is active again", () => {
			reportAppState("background");

			reportAppState("active");

			expect(focusManager.isFocused()).toBe(true);
		});

		it("holds an interval refetch in background and resumes it when the app comes back", async () => {
			jest.useFakeTimers();
			const queryFn = jest.fn(async () => LESSON_PLANS);
			const observer = new QueryObserver(queryClient, {
				queryKey: queryKeys.lessonPlans,
				queryFn,
				refetchInterval: POLLING_INTERVAL_MS,
			});
			stopWatching = observer.subscribe(() => {});
			await jest.advanceTimersByTimeAsync(POLLING_INTERVAL_MS);
			expect(queryFn).toHaveBeenCalledTimes(2);

			reportAppState("background");
			await jest.advanceTimersByTimeAsync(3 * POLLING_INTERVAL_MS);
			expect(queryFn).toHaveBeenCalledTimes(2);

			reportAppState("active");
			await jest.advanceTimersByTimeAsync(POLLING_INTERVAL_MS);
			expect(queryFn).toHaveBeenCalledTimes(3);
		});

		it("stops listening to the app state when the query client is unmounted", () => {
			const { subscription } = latestAppStateSubscription();
			expect(subscription.remove).not.toHaveBeenCalled();

			queryClient.unmount();

			expect(subscription.remove).toHaveBeenCalledTimes(1);
			// O `afterEach` desmonta de novo: a montagem devolve o par.
			queryClient.mount();
		});
	});

	describe("mutations", () => {
		it("fails right away without network instead of waiting in a queue", async () => {
			reportNetworkState(DISCONNECTED);
			const networkError = apiError("NETWORK_UNAVAILABLE");
			const mutationFn = jest.fn(async () => {
				throw networkError;
			});
			const mutation = new MutationObserver(queryClient, { mutationFn });

			await expect(mutation.mutate()).rejects.toBe(networkError);

			expect(mutationFn).toHaveBeenCalledTimes(1);
			expect(mutation.getCurrentResult().isPaused).toBe(false);
		});
	});

	describe("persisted cache", () => {
		beforeEach(useFakeClock);

		it("restores from the device what was saved", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			await saveCache();
			queryClient.clear();

			await restoreCache();

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toEqual(
				LESSON_PLANS,
			);
		});

		it("still restores the cache just before the maximum age", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			const savedAt = Date.now();
			await saveCache();
			queryClient.clear();
			jest.setSystemTime(savedAt + PERSISTED_CACHE_MAX_AGE_MS - 1);

			await restoreCache();

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toEqual(
				LESSON_PLANS,
			);
		});

		it("discards the cache older than the maximum age", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			const savedAt = Date.now();
			await saveCache();
			queryClient.clear();
			jest.setSystemTime(savedAt + PERSISTED_CACHE_MAX_AGE_MS + 1);

			await restoreCache();

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
			expect(await AsyncStorage.getAllKeys()).toEqual([]);
		});
	});

	describe("clearPersistedCache", () => {
		beforeEach(useFakeClock);

		it("erases the cache from memory and from the device", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			await saveCache();
			expect(await AsyncStorage.getAllKeys()).toHaveLength(1);

			await clearPersistedCache();

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
			expect(await AsyncStorage.getAllKeys()).toEqual([]);
		});

		it("leaves nothing to restore for the next user", async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
			await saveCache();

			await clearPersistedCache();
			await restoreCache();

			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
		});

		it("works when there is no cache to erase", async () => {
			await expect(clearPersistedCache()).resolves.toBeUndefined();
		});
	});
});
