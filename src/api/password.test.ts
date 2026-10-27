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

import { ApiError, bindApiAuth } from "./client";
import {
	changePassword,
	confirmPasswordReset,
	requestPasswordReset,
	useChangePassword,
	useConfirmPasswordReset,
	useRequestPasswordReset,
} from "./password";

const ACCESS_TOKEN = "access-token";
const EMAIL = "ana@escola.br";
const CONFIRMATION = {
	uid: "MGIwZjNjMWU",
	token: "d0k1-4f3a9c",
	new_password: "Senha@123",
};
const CHANGE = { current_password: "Antiga@123", new_password: "Senha@123" };

describe("password api", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	const onUnauthorized = jest.fn(async () => false);

	beforeEach(() => {
		api = installFakeApi();
		onUnauthorized.mockClear();
		unbindAuth = bindApiAuth({
			getAccessToken: () => ACCESS_TOKEN,
			onUnauthorized,
		});
	});

	afterEach(() => {
		unbindAuth();
	});

	describe("requestPasswordReset", () => {
		it("sends only the e-mail, without a session, and resolves on 204", async () => {
			api.on("POST", "/auth/password/reset/", () => ({ status: 204 }));

			await expect(
				requestPasswordReset({ email: EMAIL }),
			).resolves.toBeUndefined();

			const [request] = api.requestsTo("POST", "/auth/password/reset/");
			expect(request.body).toEqual({ email: EMAIL });
			expect(request.authorization).toBeUndefined();
		});

		it("rejects with the backend message when the requests are limited", async () => {
			api.on("POST", "/auth/password/reset/", () =>
				errorResponse(429, "RATE_LIMITED", "Muitas tentativas."),
			);

			await expect(
				requestPasswordReset({ email: EMAIL }),
			).rejects.toMatchObject({
				code: "RATE_LIMITED",
				userMessage: "Muitas tentativas.",
			});
		});
	});

	describe("confirmPasswordReset", () => {
		it("sends the uid, the token and the new password, without a session", async () => {
			api.on("POST", "/auth/password/reset/confirm/", () => ({ status: 204 }));

			await expect(confirmPasswordReset(CONFIRMATION)).resolves.toBeUndefined();

			const [request] = api.requestsTo("POST", "/auth/password/reset/confirm/");
			expect(request.body).toEqual(CONFIRMATION);
			expect(request.authorization).toBeUndefined();
		});

		it("does not start a refresh on 401, since there is no session", async () => {
			api.on("POST", "/auth/password/reset/confirm/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Não autenticado."),
			);

			await expect(confirmPasswordReset(CONFIRMATION)).rejects.toBeInstanceOf(
				ApiError,
			);
			expect(onUnauthorized).not.toHaveBeenCalled();
		});
	});

	describe("changePassword", () => {
		it("sends the current and the new password with the session", async () => {
			api.on("POST", "/auth/password/", () => ({ status: 204 }));

			await expect(changePassword(CHANGE)).resolves.toBeUndefined();

			const [request] = api.requestsTo("POST", "/auth/password/");
			expect(request.body).toEqual(CHANGE);
			expect(request.authorization).toBe(`Bearer ${ACCESS_TOKEN}`);
		});

		it("rejects with the wrong current password in the details", async () => {
			api.on("POST", "/auth/password/", () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					current_password: ["Senha atual incorreta."],
				}),
			);

			await expect(changePassword(CHANGE)).rejects.toMatchObject({
				code: "VALIDATION",
				details: { current_password: ["Senha atual incorreta."] },
			});
		});
	});

	describe("hooks", () => {
		const queryClient = new QueryClient({
			defaultOptions: { mutations: { gcTime: Number.POSITIVE_INFINITY } },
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

		it("requests the reset link through the mutation", async () => {
			api.on("POST", "/auth/password/reset/", () => ({ status: 204 }));
			const { result } = await renderHook(() => useRequestPasswordReset(), {
				wrapper,
			});

			await act(() => result.current.mutateAsync({ email: EMAIL }));

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
			expect(api.requestsTo("POST", "/auth/password/reset/")).toHaveLength(1);
		});

		it("confirms the reset through the mutation", async () => {
			api.on("POST", "/auth/password/reset/confirm/", () => ({ status: 204 }));
			const { result } = await renderHook(() => useConfirmPasswordReset(), {
				wrapper,
			});

			await act(() => result.current.mutateAsync(CONFIRMATION));

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
		});

		it("changes the password through the mutation", async () => {
			api.on("POST", "/auth/password/", () => ({ status: 204 }));
			const { result } = await renderHook(() => useChangePassword(), {
				wrapper,
			});

			await act(() => result.current.mutateAsync(CHANGE));

			await waitFor(() => expect(result.current.isSuccess).toBe(true));
		});
	});
});
