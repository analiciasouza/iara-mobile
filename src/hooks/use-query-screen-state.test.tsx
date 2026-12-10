import { onlineManager } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";

import { ApiError } from "@/api/client";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";

import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "./use-query-screen-state";

type ScreenQuery = Parameters<typeof useQueryScreenState>[0][number];

const FORBIDDEN_MESSAGE = "Você não pode ver este conteúdo.";

function queryWith(overrides: Partial<ScreenQuery> = {}): ScreenQuery {
	return {
		data: undefined,
		isError: false,
		error: null,
		isFetching: false,
		refetch: jest.fn(),
		...overrides,
	};
}

function loaded(): ScreenQuery {
	return queryWith({ data: ["conteúdo"] });
}

function fetching(): ScreenQuery {
	return queryWith({ isFetching: true });
}

function failed(overrides: Partial<ScreenQuery> = {}): ScreenQuery {
	return queryWith({
		isError: true,
		error: new ApiError({
			code: "FORBIDDEN",
			request: "GET /wellbeing/modules/",
			userMessage: FORBIDDEN_MESSAGE,
		}),
		...overrides,
	});
}

async function stateOf(queries: ScreenQuery[]) {
	const { result } = await renderHook(() => useQueryScreenState(queries));
	return result.current;
}

describe("useQueryScreenState", () => {
	afterEach(async () => {
		await act(async () => onlineManager.setOnline(true));
	});

	it("is loading while a query has no data yet", async () => {
		expect(await stateOf([fetching()])).toEqual({ kind: "loading" });
		expect(await stateOf([loaded(), fetching()])).toEqual({ kind: "loading" });
	});

	it("is ready, and online, when every query has data", async () => {
		expect(await stateOf([loaded(), loaded()])).toEqual({
			kind: "ready",
			isOffline: false,
		});
	});

	it("is ready with empty data: an empty list is not a missing one", async () => {
		expect(await stateOf([queryWith({ data: [] })])).toEqual({
			kind: "ready",
			isOffline: false,
		});
	});

	it("keeps showing cached data when the refresh fails", async () => {
		expect(await stateOf([failed({ data: ["conteúdo"] })])).toEqual({
			kind: "ready",
			isOffline: false,
		});
	});

	it("flags cached data as possibly outdated when the device is offline", async () => {
		onlineManager.setOnline(false);

		expect(await stateOf([loaded()])).toEqual({
			kind: "ready",
			isOffline: true,
		});
	});

	it("is an error, with the message for the screen, when a query without data fails", async () => {
		const state = await stateOf([loaded(), failed()]);

		expect(state).toMatchObject({
			kind: "error",
			message: FORBIDDEN_MESSAGE,
			isRetrying: false,
		});
	});

	it("is an offline error when there is no network and nothing cached", async () => {
		onlineManager.setOnline(false);

		const state = await stateOf([fetching()]);

		expect(state).toMatchObject({
			kind: "error",
			message: OFFLINE_MESSAGE,
			// A busca está pausada: mostrar progresso seria prometer uma resposta que não vem.
			isRetrying: false,
		});
	});

	it("prefers the failure message over the offline one", async () => {
		onlineManager.setOnline(false);

		expect(await stateOf([failed()])).toMatchObject({
			kind: "error",
			message: FORBIDDEN_MESSAGE,
		});
	});

	it("shows the retry in progress while a failed query is fetching again", async () => {
		expect(await stateOf([failed({ isFetching: true })])).toMatchObject({
			kind: "error",
			isRetrying: true,
		});
	});

	it("retries only the queries that have no data", async () => {
		const cached = loaded();
		const broken = failed();
		const pending = queryWith();
		const state = await stateOf([cached, broken, pending]);

		if (state.kind !== "error") {
			throw new Error(`expected the error state, got ${state.kind}`);
		}
		state.retry();

		expect(broken.refetch).toHaveBeenCalledTimes(1);
		expect(pending.refetch).toHaveBeenCalledTimes(1);
		expect(cached.refetch).not.toHaveBeenCalled();
	});

	it("leaves the offline error as soon as the network is back", async () => {
		onlineManager.setOnline(false);
		const queries = [fetching()];
		const { result } = await renderHook(() => useQueryScreenState(queries));
		expect(result.current.kind).toBe("error");

		await act(async () => onlineManager.setOnline(true));

		expect(result.current).toEqual({ kind: "loading" });
	});
});

describe("withoutOfflinePlaceholder", () => {
	const previousWindow = { ...loaded(), isPlaceholderData: true };

	it("keeps the previous window while online, as the new one is on its way", () => {
		expect(withoutOfflinePlaceholder(previousWindow, true)).toBe(
			previousWindow,
		);
	});

	it("keeps the data of the window itself, online or not", () => {
		const ownWindow = { ...loaded(), isPlaceholderData: false };

		expect(withoutOfflinePlaceholder(ownWindow, false)).toBe(ownWindow);
	});

	it("drops the previous window without connection, keeping how to retry", () => {
		const query = withoutOfflinePlaceholder(previousWindow, false);

		expect(query).toEqual({
			data: undefined,
			isError: false,
			error: null,
			isFetching: false,
			refetch: previousWindow.refetch,
		});
	});
});
