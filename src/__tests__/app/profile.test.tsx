import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager, QueryClientProvider } from "@tanstack/react-query";
import { Slot } from "expo-router";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";

import type { LessonPlan } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import ProfileScreen from "@/app/(app)/profile/index";
import { AuthProvider } from "@/auth/auth-context";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { AVATAR_TEST_ID } from "@/components/ui/avatar";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import { instantAt } from "@/test-support/lesson-fixtures";
import {
	COLD_WAR,
	ETHICS,
	lessonPlanPath,
	lessonPlansPage,
	lessonPlansPagePath,
	serveLessonPlans,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana.souza@escola.br",
	name: "Ana Lúcia Souza",
	role: "TEACHER",
	is_active: true,
	memberships: [],
	photo: null,
};
const SCREEN_TITLE = "Meu Perfil";
const LIST_TEST_ID = "profile-history";
const LOADING_LABEL = "Carregando histórico";
const SEARCH_LABEL = "Buscar no histórico";
const EMPTY_HISTORY_MESSAGE =
	"Seu histórico ainda está vazio. Os planos de aula que você criar aparecem aqui.";
const NO_SEARCH_RESULTS_MESSAGE = "Nenhum item do histórico com esse título.";

// Datas de criação em relógio local, para a data exibida ser a mesma em qualquer fuso.
const OLDEST: LessonPlan = { ...COLD_WAR, created_at: instantAt(-13, 9) };
const MIDDLE: LessonPlan = { ...ETHICS, created_at: instantAt(-4, 9) };
const NEWEST: LessonPlan = { ...VARGAS_ERA, created_at: instantAt(0, 8) };
// Na ordem da API, que não é a do histórico.
const PLANS = [MIDDLE, OLDEST, NEWEST];

// A tela lê a sessão do contexto e o cache de queries: fora do app, quem os fornece é este layout.
function StandaloneLayout() {
	return (
		<QueryClientProvider client={queryClient}>
			<AuthProvider>
				<Slot />
			</AuthProvider>
		</QueryClientProvider>
	);
}

async function openProfile() {
	const router = await renderRouter(APP_DIRECTORY, { initialUrl: "/profile" });
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

async function openLoadedProfile() {
	const opened = await openProfile();
	await screen.findByTestId(LIST_TEST_ID);
	return opened;
}

function historyTitles() {
	return screen
		.queryAllByRole("button", { name: /^Ver: / })
		.map((button) =>
			String(button.props.accessibilityLabel).replace("Ver: ", ""),
		);
}

function button(name: string | RegExp) {
	return screen.getByRole("button", { name });
}

describe("profile screen", () => {
	let api: FakeApi;

	beforeEach(async () => {
		api = installFakeApi();
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		serveLessonPlans(api, PLANS);
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
		// temporizador de descarte pendurado e o Jest não termina.
		await queryClient.cancelQueries();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	describe("header", () => {
		it("shows the name, the e-mail and the avatar with the initials", async () => {
			await openProfile();

			expect(await screen.findByText(TEACHER.name)).toBeOnTheScreen();
			expect(screen.getByText(TEACHER.email)).toBeOnTheScreen();
			expect(
				screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true }),
			).toHaveTextContent("AS");
		});

		it("shows the photo of the user in the avatar", async () => {
			const photoUrl = "http://192.168.0.10:8000/media/users/ana.jpg";
			api.on("GET", "/auth/me/", () => ({
				status: 200,
				body: { ...TEACHER, photo: photoUrl },
			}));
			await openProfile();
			await screen.findByText(TEACHER.name);

			expect(
				screen.getByTestId("expo-image", { includeHiddenElements: true }),
			).toHaveProp("source", photoUrl);
		});

		it("shows only the avatar while the user cannot be loaded", async () => {
			api.on("GET", "/auth/me/", () =>
				errorResponse(403, "FORBIDDEN", "Sem acesso."),
			);
			await openLoadedProfile();

			expect(screen.queryByText(TEACHER.email)).toBeNull();
			expect(
				screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true }),
			).toHaveTextContent("");
		});

		it("opens the settings", async () => {
			const { router } = await openProfile();

			await fireEvent.press(button("Configurações"));

			expect(router.getPathname()).toBe("/profile/settings");
			expect(
				screen.getByRole("header", { name: "Informações" }),
			).toBeOnTheScreen();
		});

		it("goes back to the Início tab when the back arrow is pressed inside the tabs", async () => {
			const { router } = await openProfile();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/");
			expect(screen.getByRole("header", { name: /^Olá/ })).toBeOnTheScreen();
		});

		it("goes to Início when the back arrow is pressed with nowhere to go back to", async () => {
			const router = await renderRouter({
				_layout: StandaloneLayout,
				index: ProfileScreen,
			});
			await screen.findByRole("header", { name: SCREEN_TITLE });

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/");
		});
	});

	describe("history", () => {
		it("lists the lesson plans from the most recently created to the oldest", async () => {
			await openLoadedProfile();

			expect(
				screen.getByRole("header", { name: "Histórico" }),
			).toBeOnTheScreen();
			expect(historyTitles()).toEqual([
				NEWEST.title,
				MIDDLE.title,
				OLDEST.title,
			]);
		});

		it("shows the type and the creation date of each item", async () => {
			await openLoadedProfile();

			expect(screen.getAllByText("Plano de aula")).toHaveLength(3);
			expect(screen.getByText("Data de criação: 14/09/2026")).toBeOnTheScreen();
			expect(screen.getByText("Data de criação: 01/09/2026")).toBeOnTheScreen();
		});

		it("opens the plan from the eye", async () => {
			const { router } = await openLoadedProfile();

			await fireEvent.press(button(`Ver: ${MIDDLE.title}`));

			expect(router.getPathname()).toBe(`/lesson-plans/${MIDDLE.id}`);
		});

		it("goes back from the opened plan to Planos de Aula, where the plan lives", async () => {
			const { router } = await openLoadedProfile();
			await fireEvent.press(button(`Ver: ${MIDDLE.title}`));

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				await screen.findByRole("header", { name: "Planos de Aula" }),
			).toBeOnTheScreen();
		});

		it("announces the loading until the plans arrive", async () => {
			const plansGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(), () => plansGate.promise);
			await openProfile();

			expect(
				await screen.findByRole("progressbar", { name: LOADING_LABEL }),
			).toBeOnTheScreen();

			await act(async () =>
				plansGate.resolve({ status: 200, body: lessonPlansPage(PLANS) }),
			);

			expect(await screen.findByTestId(LIST_TEST_ID)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});

		it("says the history is empty when there is no plan", async () => {
			serveLessonPlans(api, []);
			await openLoadedProfile();

			expect(screen.getByText(EMPTY_HISTORY_MESSAGE)).toBeOnTheScreen();
		});

		it("shows the error with a way to try again", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", "Você não tem acesso aos planos."),
			);
			await openProfile();

			expect(
				await screen.findByText("Você não tem acesso aos planos."),
			).toBeOnTheScreen();

			serveLessonPlans(api, PLANS);
			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByTestId(LIST_TEST_ID)).toBeOnTheScreen();
			expect(historyTitles()).toHaveLength(3);
		});

		it("updates the list when pulled down", async () => {
			await openLoadedProfile();
			serveLessonPlans(api, [NEWEST]);

			await act(async () => {
				screen.getByTestId(LIST_TEST_ID).props.onRefresh();
			});

			await waitFor(() => expect(historyTitles()).toEqual([NEWEST.title]));
			expect(screen.getByTestId(LIST_TEST_ID).props.refreshing).toBe(false);
		});
	});

	describe("search", () => {
		it("keeps only the items whose title matches what is typed", async () => {
			await openLoadedProfile();

			await fireEvent.press(button(SEARCH_LABEL));
			await fireEvent.changeText(screen.getByLabelText(SEARCH_LABEL), "etica");

			expect(historyTitles()).toEqual([ETHICS.title]);
		});

		it("says nothing was found when no title matches", async () => {
			await openLoadedProfile();

			await fireEvent.press(button(SEARCH_LABEL));
			await fireEvent.changeText(
				screen.getByLabelText(SEARCH_LABEL),
				"química",
			);

			expect(historyTitles()).toEqual([]);
			expect(screen.getByText(NO_SEARCH_RESULTS_MESSAGE)).toBeOnTheScreen();
		});

		it("closes the search and shows every item again", async () => {
			await openLoadedProfile();
			await fireEvent.press(button(SEARCH_LABEL));
			await fireEvent.changeText(screen.getByLabelText(SEARCH_LABEL), "etica");

			await fireEvent.press(button("Fechar busca"));

			expect(screen.queryByPlaceholderText("Digite o título")).toBeNull();
			expect(button(SEARCH_LABEL)).toBeOnTheScreen();
			expect(historyTitles()).toHaveLength(3);
		});
	});

	describe("deletion", () => {
		it("deletes the plan after the confirmation and updates the history", async () => {
			api.on("DELETE", lessonPlanPath(OLDEST.id), () => ({ status: 204 }));
			await openLoadedProfile();

			await fireEvent.press(button(`Excluir: ${OLDEST.title}`));
			expect(
				screen.getByRole("header", { name: "Excluir este plano de aula?" }),
			).toBeOnTheScreen();
			serveLessonPlans(api, [MIDDLE, NEWEST]);
			await fireEvent.press(button("Excluir"));

			expect(
				await screen.findByText("Plano de aula excluído."),
			).toBeOnTheScreen();
			await waitFor(() =>
				expect(historyTitles()).toEqual([NEWEST.title, MIDDLE.title]),
			);
			expect(api.requestsTo("DELETE", lessonPlanPath(OLDEST.id))).toHaveLength(
				1,
			);
		});

		it("keeps the plan when the confirmation is canceled", async () => {
			await openLoadedProfile();

			await fireEvent.press(button(`Excluir: ${OLDEST.title}`));
			await fireEvent.press(button("Cancelar"));

			expect(
				screen.queryByRole("header", { name: "Excluir este plano de aula?" }),
			).toBeNull();
			expect(historyTitles()).toHaveLength(3);
			expect(api.requestsTo("DELETE", lessonPlanPath(OLDEST.id))).toHaveLength(
				0,
			);
		});

		it("shows the message of the backend when the deletion fails", async () => {
			api.on("DELETE", lessonPlanPath(OLDEST.id), () =>
				errorResponse(404, "NOT_FOUND", "Plano não encontrado."),
			);
			await openLoadedProfile();

			await fireEvent.press(button(`Excluir: ${OLDEST.title}`));
			await fireEvent.press(button("Excluir"));

			expect(
				await screen.findByText("Plano não encontrado."),
			).toBeOnTheScreen();
		});
	});

	describe("without connection", () => {
		it("shows the cached history with the warning and does not allow deleting", async () => {
			queryClient.setQueryData(queryKeys.me, TEACHER);
			queryClient.setQueryData(queryKeys.lessonPlansAll, PLANS);
			await act(async () => onlineManager.setOnline(false));
			await openLoadedProfile();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByText(TEACHER.name)).toBeOnTheScreen();
			expect(historyTitles()).toHaveLength(3);
			expect(button(`Excluir: ${OLDEST.title}`)).toBeDisabled();
			expect(button(`Ver: ${OLDEST.title}`)).toBeEnabled();
		});

		it("does not try to update the list when pulled down", async () => {
			queryClient.setQueryData(queryKeys.lessonPlansAll, PLANS);
			await act(async () => onlineManager.setOnline(false));
			await openLoadedProfile();

			await act(async () => {
				screen.getByTestId(LIST_TEST_ID).props.onRefresh();
			});

			expect(screen.getByTestId(LIST_TEST_ID).props.refreshing).toBe(false);
			expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(0);
		});

		it("shows the connection message when there is nothing in the cache", async () => {
			await act(async () => onlineManager.setOnline(false));
			await openProfile();

			expect(await screen.findByText(OFFLINE_MESSAGE)).toBeOnTheScreen();
		});
	});
});
