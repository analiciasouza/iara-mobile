import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { bindApiAuth } from "@/api/client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import { COLD_WAR, lessonPlanPath } from "@/test-support/lesson-plan-fixtures";

import {
	PLAN_DELETED_MESSAGE,
	useLessonPlanDeletion,
} from "./use-lesson-plan-deletion";

// Sem coleta de cache: o temporizador dela seguraria o Jest aberto depois do último teste.
function newQueryClient() {
	return new QueryClient({
		defaultOptions: {
			queries: { retry: false, gcTime: Number.POSITIVE_INFINITY },
			mutations: { gcTime: Number.POSITIVE_INFINITY },
		},
	});
}

describe("useLessonPlanDeletion", () => {
	let api: FakeApi;
	let unbindAuth: () => void;
	let queryClient: QueryClient;

	function renderDeletion() {
		return renderHook(useLessonPlanDeletion, {
			wrapper: ({ children }: { children: ReactNode }) => (
				<QueryClientProvider client={queryClient}>
					{children}
				</QueryClientProvider>
			),
		});
	}

	beforeEach(() => {
		api = installFakeApi();
		queryClient = newQueryClient();
		unbindAuth = bindApiAuth({
			getAccessToken: () => "access-token",
			onUnauthorized: async () => false,
		});
	});

	afterEach(() => {
		unbindAuth();
		queryClient.clear();
	});

	it("starts with no plan waiting for confirmation and no feedback", async () => {
		const { result } = await renderDeletion();

		expect(result.current.planToDelete).toBeNull();
		expect(result.current.feedback).toBeNull();
		expect(result.current.isDeleting).toBe(false);
	});

	it("keeps the plan the user asked to delete until the confirmation is answered", async () => {
		const { result } = await renderDeletion();

		await act(async () => result.current.askToDelete(COLD_WAR));
		expect(result.current.planToDelete).toEqual(COLD_WAR);

		await act(async () => result.current.cancelDeletion());
		expect(result.current.planToDelete).toBeNull();
	});

	it("deletes the plan, confirms it and closes the confirmation", async () => {
		api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => ({ status: 204 }));
		const { result } = await renderDeletion();
		await act(async () => result.current.askToDelete(COLD_WAR));

		await act(async () => result.current.confirmDeletion(COLD_WAR));

		await waitFor(() =>
			expect(result.current.feedback).toEqual({
				tone: "success",
				message: PLAN_DELETED_MESSAGE,
			}),
		);
		expect(result.current.planToDelete).toBeNull();
		expect(api.requestsTo("DELETE", lessonPlanPath(COLD_WAR.id))).toHaveLength(
			1,
		);
	});

	it("shows the message of the backend when the deletion fails", async () => {
		api.on("DELETE", lessonPlanPath(COLD_WAR.id), () =>
			errorResponse(404, "NOT_FOUND", "Plano não encontrado."),
		);
		const { result } = await renderDeletion();
		await act(async () => result.current.askToDelete(COLD_WAR));

		await act(async () => result.current.confirmDeletion(COLD_WAR));

		await waitFor(() =>
			expect(result.current.feedback).toEqual({
				tone: "error",
				message: "Plano não encontrado.",
			}),
		);
		expect(result.current.planToDelete).toBeNull();
	});

	it("does not close the confirmation while the deletion is on its way", async () => {
		const deleteGate = deferred<FakeApiResponse>();
		api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => deleteGate.promise);
		const { result } = await renderDeletion();
		await act(async () => result.current.askToDelete(COLD_WAR));

		await act(async () => result.current.confirmDeletion(COLD_WAR));
		await waitFor(() => expect(result.current.isDeleting).toBe(true));
		await act(async () => result.current.cancelDeletion());

		expect(result.current.planToDelete).toEqual(COLD_WAR);
		await act(async () => deleteGate.resolve({ status: 204 }));
		await waitFor(() => expect(result.current.planToDelete).toBeNull());
	});
});
