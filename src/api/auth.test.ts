import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import { createElement, type ReactNode } from "react";

import {
	errorResponse,
	type FakeApi,
	installFakeApi,
} from "@/test-support/fake-api";
import {
	fetchCurrentUser,
	refreshTokenPair,
	requestTokenPair,
	revokeRefreshToken,
	updateCurrentUser,
	useCurrentUser,
	useUpdateCurrentUser,
} from "./auth";
import { ApiError, bindApiAuth } from "./client";
import { queryKeys } from "./query-keys";

const CREDENTIALS = { email: "ana@escola.br", password: "Senha@123" };
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const RENEWED_TOKEN_PAIR = { access: "new-access", refresh: "new-refresh" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: CREDENTIALS.email,
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
	photo: null,
};

describe("auth api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	const onUnauthorized = jest.fn(async () => false);

	beforeEach(() => {
		api = installFakeApi();
		onUnauthorized.mockClear();
		unbindAuth = bindApiAuth({
			getAccessToken: () => TOKEN_PAIR.access,
			onUnauthorized,
		});
	});

	afterEach(() => {
		unbindAuth();
	});

	describe("requestTokenPair", () => {
		it("sends the credentials and returns only the token pair", async () => {
			api.on("POST", "/auth/token/", () => ({
				status: 200,
				body: { ...CREDENTIALS, ...TOKEN_PAIR },
			}));

			const tokenPair = await requestTokenPair(CREDENTIALS);

			expect(tokenPair).toEqual(TOKEN_PAIR);
			expect(api.requestsTo("POST", "/auth/token/")[0].body).toEqual(
				CREDENTIALS,
			);
		});

		it("goes out without a session and does not start a refresh on 401", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);

			const failure = await requestTokenPair(CREDENTIALS).catch(
				(error: unknown) => error,
			);

			expect(failure).toBeInstanceOf(ApiError);
			expect((failure as ApiError).code).toBe("UNAUTHENTICATED");
			expect(onUnauthorized).not.toHaveBeenCalled();
			expect(
				api.requestsTo("POST", "/auth/token/")[0].authorization,
			).toBeUndefined();
		});
	});

	describe("refreshTokenPair", () => {
		it("trades the refresh token for the rotated pair", async () => {
			api.on("POST", "/auth/token/refresh/", () => ({
				status: 200,
				body: RENEWED_TOKEN_PAIR,
			}));

			const renewed = await refreshTokenPair(TOKEN_PAIR.refresh);

			const [request] = api.requestsTo("POST", "/auth/token/refresh/");
			expect(renewed).toEqual(RENEWED_TOKEN_PAIR);
			expect(request.body).toEqual({ refresh: TOKEN_PAIR.refresh });
			expect(request.authorization).toBeUndefined();
		});

		it("does not start another refresh when the refresh itself gets a 401", async () => {
			api.on("POST", "/auth/token/refresh/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Token inválido."),
			);

			await expect(refreshTokenPair(TOKEN_PAIR.refresh)).rejects.toMatchObject({
				code: "UNAUTHENTICATED",
			});
			expect(onUnauthorized).not.toHaveBeenCalled();
		});
	});

	describe("fetchCurrentUser", () => {
		it("asks for the signed-in user with the session token", async () => {
			api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));

			const currentUser = await fetchCurrentUser();

			expect(currentUser).toEqual(TEACHER);
			expect(api.requestsTo("GET", "/auth/me/")[0].authorization).toBe(
				`Bearer ${TOKEN_PAIR.access}`,
			);
		});
	});

	describe("useCurrentUser", () => {
		// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
		// Dado sempre no prazo: o que já está em cache não é buscado de novo.
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: {
					retry: false,
					gcTime: Number.POSITIVE_INFINITY,
					staleTime: Number.POSITIVE_INFINITY,
				},
			},
		});

		function wrapper({ children }: { children: ReactNode }) {
			return createElement(
				QueryClientProvider,
				{ client: queryClient },
				children,
			);
		}

		afterEach(async () => {
			// Desmonta antes de limpar o cache: a limpeza avisaria um hook ainda montado.
			await cleanup();
			queryClient.clear();
		});

		it("fetches the signed-in user and caches it under the me key", async () => {
			api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));

			const { result } = await renderHook(() => useCurrentUser(), { wrapper });

			await waitFor(() => expect(result.current.data).toEqual(TEACHER));
			expect(queryClient.getQueryData(queryKeys.me)).toEqual(TEACHER);
		});

		it("starts from the user that the login left in the cache, without a request", async () => {
			queryClient.setQueryData(queryKeys.me, TEACHER);

			const { result } = await renderHook(() => useCurrentUser(), { wrapper });

			expect(result.current.data).toEqual(TEACHER);
			expect(api.requestsTo("GET", "/auth/me/")).toHaveLength(0);
		});
	});

	describe("updateCurrentUser", () => {
		it("sends only the name, as JSON with the session, and returns the updated profile", async () => {
			const renamed = { ...TEACHER, name: "Ana Souza" };
			api.on("PATCH", "/auth/me/", () => ({ status: 200, body: renamed }));

			const user = await updateCurrentUser({ name: "Ana Souza" });

			const [request] = api.requestsTo("PATCH", "/auth/me/");
			expect(user).toEqual(renamed);
			expect(request.body).toEqual({ name: "Ana Souza" });
			expect(request.authorization).toBe(`Bearer ${TOKEN_PAIR.access}`);
		});

		it("rejects with the fields the backend refused", async () => {
			api.on("PATCH", "/auth/me/", () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					name: ["Este campo não pode ser em branco."],
				}),
			);

			await expect(updateCurrentUser({ name: "x" })).rejects.toMatchObject({
				code: "VALIDATION",
				details: { name: ["Este campo não pode ser em branco."] },
			});
		});
	});

	describe("useUpdateCurrentUser", () => {
		const queryClient = new QueryClient({
			defaultOptions: {
				queries: { gcTime: Number.POSITIVE_INFINITY },
				mutations: { gcTime: Number.POSITIVE_INFINITY },
			},
		});

		function wrapper({ children }: { children: ReactNode }) {
			return createElement(
				QueryClientProvider,
				{ client: queryClient },
				children,
			);
		}

		afterEach(async () => {
			await cleanup();
			queryClient.clear();
		});

		it("puts the profile from the response in the me cache, without another request", async () => {
			const renamed = { ...TEACHER, name: "Ana Souza" };
			queryClient.setQueryData(queryKeys.me, TEACHER);
			api.on("PATCH", "/auth/me/", () => ({ status: 200, body: renamed }));
			const { result } = await renderHook(() => useUpdateCurrentUser(), {
				wrapper,
			});

			await act(() => result.current.mutateAsync({ name: "Ana Souza" }));

			expect(queryClient.getQueryData(queryKeys.me)).toEqual(renamed);
			expect(api.requestsTo("GET", "/auth/me/")).toHaveLength(0);
		});

		it("keeps the cached user when the change fails", async () => {
			queryClient.setQueryData(queryKeys.me, TEACHER);
			api.failNetwork("PATCH", "/auth/me/");
			const { result } = await renderHook(() => useUpdateCurrentUser(), {
				wrapper,
			});

			await act(async () => {
				await result.current
					.mutateAsync({ name: "Ana Souza" })
					.catch(() => undefined);
			});

			await waitFor(() =>
				expect(result.current.error).toMatchObject({
					code: "NETWORK_UNAVAILABLE",
				}),
			);
			expect(queryClient.getQueryData(queryKeys.me)).toEqual(TEACHER);
		});
	});

	describe("revokeRefreshToken", () => {
		it("sends the refresh token to be invalidated", async () => {
			api.on("POST", "/auth/logout/", () => ({ status: 204 }));

			await expect(
				revokeRefreshToken(TOKEN_PAIR.refresh),
			).resolves.toBeUndefined();

			expect(api.requestsTo("POST", "/auth/logout/")[0].body).toEqual({
				refresh: TOKEN_PAIR.refresh,
			});
		});

		it("rejects when the backend refuses", async () => {
			api.on("POST", "/auth/logout/", () =>
				errorResponse(500, "INTERNAL_ERROR", "Erro interno."),
			);

			await expect(
				revokeRefreshToken(TOKEN_PAIR.refresh),
			).rejects.toMatchObject({ code: "INTERNAL_ERROR" });
		});
	});
});
