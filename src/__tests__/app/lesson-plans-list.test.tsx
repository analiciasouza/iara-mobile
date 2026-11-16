import AsyncStorage from "@react-native-async-storage/async-storage";
import { type InfiniteData, onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";

import type { LessonPlan, LessonPlanPage } from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import { serveActivities } from "@/test-support/activity-fixtures";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
	queryParamsOf,
} from "@/test-support/fake-api";
import { serveLessons } from "@/test-support/lesson-fixtures";
import {
	BRAZIL_EMPIRE,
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
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const LIST_TEST_ID = "lesson-plans-list";
const LIST_TITLE = "Meus Planos de Aula";
const CREATE_LABEL = "Criar Plano com IARA";
const NO_PLANS_MESSAGE =
	"Você ainda não tem planos de aula. Toque em “Criar Plano com IARA” para começar.";
const NO_PLANS_IN_FILTER_MESSAGE =
	"Nenhum plano de aula encontrado com esse filtro.";
const PLAN_DELETED_MESSAGE = "Plano de aula excluído.";
const DELETE_TITLE = "Excluir este plano de aula?";
const FORBIDDEN_MESSAGE = "Você não tem acesso aos planos de aula.";
const DELETE_FAILED_MESSAGE = "Não foi possível excluir o plano agora.";
const LOADING_MORE_LABEL = "Carregando mais planos de aula";
const LOAD_MORE_LABEL = "Carregar mais planos";

async function openLessonPlans() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: "/lesson-plans",
	});
	await screen.findByRole("header", { name: "Planos de Aula" });
	return { router };
}

async function openLoadedLessonPlans() {
	const opened = await openLessonPlans();
	await screen.findByRole("header", { name: LIST_TITLE });
	return opened;
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function menuButton(plan: LessonPlan) {
	return button(`Mais ações: ${plan.title}`);
}

function card(plan: LessonPlan) {
	return screen.queryByText(plan.title);
}

function list() {
	return screen.getByTestId(LIST_TEST_ID);
}

const MODAL_HOST = "Modal";

type HostElement = ReturnType<typeof screen.getByRole>;

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

async function openMenuOf(plan: LessonPlan) {
	await fireEvent.press(menuButton(plan));
	await screen.findByRole("menuitem", { name: "Ver plano" });
}

async function askToDelete(plan: LessonPlan) {
	await openMenuOf(plan);
	await fireEvent.press(screen.getByRole("menuitem", { name: "Excluir" }));
	await screen.findByRole("header", { name: DELETE_TITLE });
}

describe("lesson plans list screen", () => {
	let api: FakeApi;
	// O que o backend de mentira tem para a lista filtrada.
	let searchablePlans: LessonPlan[];

	function listRequests(page = 1) {
		return api.requestsTo("GET", lessonPlansPagePath(page));
	}

	// Requisições da lista com busca ou disciplina, com os parâmetros já decodificados.
	function filteredListRequests() {
		return api
			.requestsToAnyQuery("GET", "/lesson-plans/")
			.map(queryParamsOf)
			.filter((params) => "search" in params || "subject" in params);
	}

	// Filtra como o backend: parte do título e disciplina inteira, sem diferenciar maiúsculas.
	function serveFilteredList() {
		api.onAnyQuery("GET", "/lesson-plans/", (request) => {
			const { search = "", subject = "" } = queryParamsOf(request);
			const matching = searchablePlans.filter(
				(plan) =>
					plan.title.toLowerCase().includes(search.toLowerCase()) &&
					(subject === "" ||
						plan.subject.toLowerCase() === subject.toLowerCase()),
			);
			return { status: 200, body: lessonPlansPage(matching) };
		});
	}

	function deleteRequests(plan: LessonPlan) {
		return api.requestsTo("DELETE", lessonPlanPath(plan.id));
	}

	function cacheList(plans: LessonPlan[]) {
		queryClient.setQueryData<InfiniteData<LessonPlanPage>>(
			queryKeys.lessonPlansList,
			{ pages: [lessonPlansPage(plans)], pageParams: [1] },
		);
	}

	// Duas páginas no backend: a primeira aponta para a segunda.
	function serveTwoPages() {
		api.on("GET", lessonPlansPagePath(1), () => ({
			status: 200,
			body: lessonPlansPage([COLD_WAR, ETHICS], { count: 3, nextPage: 2 }),
		}));
		api.on("GET", lessonPlansPagePath(2), () => ({
			status: 200,
			body: lessonPlansPage([VARGAS_ERA], { count: 3 }),
		}));
	}

	beforeEach(async () => {
		api = installFakeApi();
		serveLessonPlans(api);
		searchablePlans = [COLD_WAR, ETHICS, VARGAS_ERA];
		serveFilteredList();
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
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

	describe("loading", () => {
		it("announces the loading under the intro until the plans arrive", async () => {
			const listGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(), () => listGate.promise);
			await openLessonPlans();

			expect(
				await screen.findByRole("progressbar", {
					name: "Carregando planos de aula",
				}),
			).toBeOnTheScreen();
			expect(button(CREATE_LABEL)).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: LIST_TITLE })).toBeNull();

			await act(async () =>
				listGate.resolve({ status: 200, body: lessonPlansPage([COLD_WAR]) }),
			);

			expect(
				await screen.findByRole("header", { name: LIST_TITLE }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
			expect(
				screen.getAllByRole("button", { name: CREATE_LABEL }),
			).toHaveLength(1);
		});
	});

	describe("with data", () => {
		it("shows the blocks of the design", async () => {
			await openLoadedLessonPlans();

			expect(
				screen.getByRole("header", {
					name: "Pronto para criar seu plano de aula?",
				}),
			).toBeOnTheScreen();
			expect(button(CREATE_LABEL)).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: "Minhas aulas" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: "Minhas atividades" }),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Organize, edite e acompanhe suas aulas interativas"),
			).toBeOnTheScreen();
		});

		it("shows each plan with its subject, class and status in text", async () => {
			await openLoadedLessonPlans();

			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(screen.getByText("Sociologia • Ensino Médio")).toBeOnTheScreen();
			expect(screen.getByText("Concluído 100%")).toBeOnTheScreen();
			expect(card(ETHICS)).toBeOnTheScreen();
			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
			expect(card(VARGAS_ERA)).toBeOnTheScreen();
			expect(screen.getByText("Erro ao Processar")).toBeOnTheScreen();
		});

		it("does not show a number of files on the cards, left out of the MVP", async () => {
			await openLoadedLessonPlans();

			expect(screen.queryByText(/arquivo/i)).toBeNull();
		});

		it("shows a PENDING plan as Em Andamento too", async () => {
			serveLessonPlans(api, [BRAZIL_EMPIRE]);
			await openLoadedLessonPlans();

			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
		});

		it("offers Todos with the total of the API and one chip per subject", async () => {
			api.on("GET", lessonPlansPagePath(), () => ({
				status: 200,
				body: lessonPlansPage([COLD_WAR, VARGAS_ERA, BRAZIL_EMPIRE], {
					count: 12,
				}),
			}));
			await openLoadedLessonPlans();

			expect(button("Todos (12)")).toBeSelected();
			expect(button("Sociologia (1)")).not.toBeSelected();
			expect(button("História (2)")).not.toBeSelected();
		});
	});

	describe("subject filter", () => {
		it("asks the API for the plans of the pressed subject", async () => {
			await openLoadedLessonPlans();

			await fireEvent.press(button("História (1)"));

			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());
			expect(card(ETHICS)).toBeNull();
			expect(button("História (1)")).toBeSelected();
			expect(button("Todos (3)")).not.toBeSelected();
			expect(filteredListRequests()).toEqual([
				{ page: "1", subject: "História" },
			]);
		});

		it("keeps the chips and their counts while a subject is selected", async () => {
			await openLoadedLessonPlans();

			await fireEvent.press(button("História (1)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());

			expect(button("Todos (3)")).toBeOnTheScreen();
			expect(button("Sociologia (1)")).toBeOnTheScreen();
			expect(button("Filosofia (1)")).toBeOnTheScreen();
		});

		it("keeps the previous plans on the screen while the subject is on its way", async () => {
			const subjectGate = deferred<FakeApiResponse>();
			await openLoadedLessonPlans();
			api.onAnyQuery("GET", "/lesson-plans/", () => subjectGate.promise);

			await fireEvent.press(button("História (1)"));

			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
			await act(async () =>
				subjectGate.resolve({
					status: 200,
					body: lessonPlansPage([VARGAS_ERA]),
				}),
			);
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());
			expect(card(VARGAS_ERA)).toBeOnTheScreen();
		});

		it("shows everything again when Todos is pressed, from the cache", async () => {
			await openLoadedLessonPlans();
			await fireEvent.press(button("História (1)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());

			await fireEvent.press(button("Todos (3)"));

			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(card(ETHICS)).toBeOnTheScreen();
			expect(card(VARGAS_ERA)).toBeOnTheScreen();
			expect(listRequests()).toHaveLength(1);
		});

		it("asks the next page of the subject with the subject", async () => {
			api.onAnyQuery("GET", "/lesson-plans/", (request) =>
				queryParamsOf(request).page === "1"
					? {
							status: 200,
							body: lessonPlansPage([VARGAS_ERA], { count: 2, nextPage: 2 }),
						}
					: {
							status: 200,
							body: lessonPlansPage([BRAZIL_EMPIRE], { count: 2 }),
						},
			);
			await openLoadedLessonPlans();
			await fireEvent.press(button("História (1)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());

			await fireEvent(list(), "endReached");

			expect(await screen.findByText(BRAZIL_EMPIRE.title)).toBeOnTheScreen();
			expect(filteredListRequests()).toEqual([
				{ page: "1", subject: "História" },
				{ page: "2", subject: "História" },
			]);
		});
	});

	describe("search", () => {
		async function openSearch() {
			await fireEvent.press(button("Buscar plano de aula"));
			return screen.findByPlaceholderText("Digite o título do plano");
		}

		it("asks the API for the typed title once the typing pauses", async () => {
			await openLoadedLessonPlans();
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "g");
			await fireEvent.changeText(searchField, "gue");
			await fireEvent.changeText(searchField, "guerra");

			await waitFor(() => expect(card(ETHICS)).toBeNull());
			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(card(VARGAS_ERA)).toBeNull();
			expect(filteredListRequests()).toEqual([{ page: "1", search: "guerra" }]);
		});

		it("does not ask the API while the typing has not paused", async () => {
			await openLoadedLessonPlans();
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "guerra");

			expect(filteredListRequests()).toHaveLength(0);
			expect(card(ETHICS)).toBeOnTheScreen();
		});

		it("sends the search without the spaces around it, and nothing for blank text", async () => {
			await openLoadedLessonPlans();
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "   ");
			await fireEvent.changeText(searchField, "  guerra ");

			await waitFor(() => expect(card(ETHICS)).toBeNull());
			expect(filteredListRequests()).toEqual([{ page: "1", search: "guerra" }]);
		});

		it("combines the search with the selected subject", async () => {
			searchablePlans = [COLD_WAR, ETHICS, VARGAS_ERA, BRAZIL_EMPIRE];
			serveLessonPlans(api, searchablePlans);
			await openLoadedLessonPlans();
			await fireEvent.press(button("História (2)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "reinado");

			await waitFor(() => expect(card(VARGAS_ERA)).toBeNull());
			expect(card(BRAZIL_EMPIRE)).toBeOnTheScreen();
			expect(filteredListRequests()).toContainEqual({
				page: "1",
				search: "reinado",
				subject: "História",
			});
		});

		it("says that nothing was found, keeping the filters on the screen", async () => {
			await openLoadedLessonPlans();
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "química");

			expect(
				await screen.findByText(NO_PLANS_IN_FILTER_MESSAGE),
			).toBeOnTheScreen();
			expect(button("Todos (3)")).toBeOnTheScreen();
			expect(button("Sociologia (1)")).toBeOnTheScreen();
		});

		it("shows every plan again at once when the search is closed", async () => {
			await openLoadedLessonPlans();
			const searchField = await openSearch();
			await fireEvent.changeText(searchField, "guerra");
			await waitFor(() => expect(card(ETHICS)).toBeNull());

			await fireEvent.press(button("Fechar busca"));

			expect(card(ETHICS)).toBeOnTheScreen();
			expect(
				screen.queryByPlaceholderText("Digite o título do plano"),
			).toBeNull();
			expect(listRequests()).toHaveLength(1);
		});

		it("explains when the search fails, with a way to try again", async () => {
			await openLoadedLessonPlans();
			api.onAnyQuery("GET", "/lesson-plans/", () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			const searchField = await openSearch();

			await fireEvent.changeText(searchField, "guerra");

			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			serveFilteredList();
			await fireEvent.press(button("Tentar novamente"));
			await waitFor(() => expect(card(COLD_WAR)).toBeOnTheScreen());
			expect(card(ETHICS)).toBeNull();
		});
	});

	describe("empty", () => {
		it("says there is no plan and how to create one, keeping the intro", async () => {
			serveLessonPlans(api, []);
			await openLoadedLessonPlans();

			expect(screen.getByText(NO_PLANS_MESSAGE)).toBeOnTheScreen();
			expect(button(CREATE_LABEL)).toBeOnTheScreen();
			expect(button("Todos (0)")).toBeSelected();
		});
	});

	describe("error", () => {
		it("shows the backend message under the intro and loads the list when the retry works", async () => {
			api.on("GET", lessonPlansPagePath(), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openLessonPlans();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(button(CREATE_LABEL)).toBeOnTheScreen();
			serveLessonPlans(api);

			await fireEvent.press(button("Tentar novamente"));

			expect(await screen.findByText(COLD_WAR.title)).toBeOnTheScreen();
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.on("GET", lessonPlansPagePath(), () => ({
				status: 403,
				body: "nope",
			}));
			await openLessonPlans();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/403|UNEXPECTED_RESPONSE|FORBIDDEN/);
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openLessonPlans();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(listRequests()).toHaveLength(0);
		});

		it("opens the cached list with the notice that it may be outdated", async () => {
			cacheList([COLD_WAR, ETHICS]);
			onlineManager.setOnline(false);
			await openLoadedLessonPlans();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(listRequests()).toHaveLength(0);
		});

		it("does not start a refresh that could never finish", async () => {
			cacheList([COLD_WAR]);
			onlineManager.setOnline(false);
			await openLoadedLessonPlans();

			await fireEvent(list(), "refresh");

			expect(list()).toHaveProp("refreshing", false);
			expect(listRequests()).toHaveLength(0);
		});
	});

	describe("deletion without connection", () => {
		it("keeps Excluir in the menu, disabled, and Ver plano available", async () => {
			cacheList([COLD_WAR, ETHICS]);
			onlineManager.setOnline(false);
			await openLoadedLessonPlans();
			await openMenuOf(COLD_WAR);
			const deleteItem = screen.getByRole("menuitem", { name: "Excluir" });

			await fireEvent.press(deleteItem);

			expect(deleteItem).toBeDisabled();
			expect(screen.getByRole("menuitem", { name: "Ver plano" })).toBeEnabled();
			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(deleteRequests(COLD_WAR)).toHaveLength(0);
		});

		it("disables the confirmation when the connection drops with it open", async () => {
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await act(async () => onlineManager.setOnline(false));
			await fireEvent.press(button("Excluir"));

			expect(button("Excluir")).toBeDisabled();
			expect(button("Cancelar")).toBeEnabled();
			expect(deleteRequests(COLD_WAR)).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again and shows what changed", async () => {
			await openLoadedLessonPlans();
			serveLessonPlans(api, [COLD_WAR, BRAZIL_EMPIRE]);

			await fireEvent(list(), "refresh");

			expect(await screen.findByText(BRAZIL_EMPIRE.title)).toBeOnTheScreen();
			expect(card(ETHICS)).toBeNull();
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("pull to refresh with a subject selected", () => {
		it("asks the API again for the subject and for the chips", async () => {
			await openLoadedLessonPlans();
			await fireEvent.press(button("História (1)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());
			searchablePlans = [COLD_WAR, VARGAS_ERA, BRAZIL_EMPIRE];
			serveLessonPlans(api, searchablePlans);

			await fireEvent(list(), "refresh");

			expect(await screen.findByText(BRAZIL_EMPIRE.title)).toBeOnTheScreen();
			expect(
				await screen.findByRole("button", { name: "História (2)" }),
			).toBeSelected();
			expect(listRequests()).toHaveLength(2);
			await waitFor(() => expect(list()).toHaveProp("refreshing", false));
		});
	});

	describe("pagination", () => {
		it("loads only the first page until the end of the list is reached", async () => {
			serveTwoPages();
			await openLoadedLessonPlans();

			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(card(VARGAS_ERA)).toBeNull();
			expect(button("Todos (3)")).toBeOnTheScreen();
			expect(listRequests(2)).toHaveLength(0);
		});

		it("adds the next page when the end of the list is reached", async () => {
			serveTwoPages();
			await openLoadedLessonPlans();

			await fireEvent(list(), "endReached");

			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(listRequests(2)).toHaveLength(1);
		});

		it("announces the loading of the next page while it is on its way", async () => {
			serveTwoPages();
			const pageGate = deferred<FakeApiResponse>();
			api.on("GET", lessonPlansPagePath(2), () => pageGate.promise);
			await openLoadedLessonPlans();

			await fireEvent(list(), "endReached");

			expect(
				await screen.findByRole("progressbar", { name: LOADING_MORE_LABEL }),
			).toBeOnTheScreen();

			await fireEvent(list(), "endReached");
			expect(listRequests(2)).toHaveLength(1);

			await act(async () =>
				pageGate.resolve({
					status: 200,
					body: lessonPlansPage([VARGAS_ERA], { count: 3 }),
				}),
			);
			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});

		it("asks nothing when the list has no next page", async () => {
			await openLoadedLessonPlans();

			await fireEvent(list(), "endReached");

			expect(listRequests(2)).toHaveLength(0);
			expect(listRequests(1)).toHaveLength(1);
		});

		it("asks nothing at the end of the list without connection", async () => {
			serveTwoPages();
			await openLoadedLessonPlans();
			await act(async () => onlineManager.setOnline(false));

			await fireEvent(list(), "endReached");

			expect(listRequests(2)).toHaveLength(0);
		});

		it("explains when the next page fails and loads it from the button, not by itself", async () => {
			serveTwoPages();
			api.on("GET", lessonPlansPagePath(2), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openLoadedLessonPlans();
			await fireEvent(list(), "endReached");
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(card(COLD_WAR)).toBeOnTheScreen();

			await fireEvent(list(), "endReached");
			expect(listRequests(2)).toHaveLength(1);

			serveTwoPages();
			await fireEvent.press(button(LOAD_MORE_LABEL));

			expect(await screen.findByText(VARGAS_ERA.title)).toBeOnTheScreen();
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});
	});

	describe("card menu", () => {
		it("offers Ver plano and Excluir for the plan of the card", async () => {
			await openLoadedLessonPlans();

			await openMenuOf(ETHICS);

			expect(
				screen.getByRole("header", { name: ETHICS.title }),
			).toBeOnTheScreen();
			expect(
				screen
					.getAllByRole("menuitem")
					.map((item) => item.props.accessibilityLabel),
			).toEqual(["Ver plano", "Excluir"]);
		});

		it("opens the detail of the plan from Ver plano, keeping the tab selected", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));
			const { router } = await openLoadedLessonPlans();
			await openMenuOf(COLD_WAR);

			await fireEvent.press(
				screen.getByRole("menuitem", { name: "Ver plano" }),
			);

			expect(router.getPathname()).toBe(`/lesson-plans/${COLD_WAR.id}`);
			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
			expect(
				await screen.findByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
		});

		it("opens the detail of the plan when the card is pressed, without the menu", async () => {
			api.on("GET", lessonPlanPath(COLD_WAR.id), () => ({
				status: 200,
				body: COLD_WAR,
			}));
			const { router } = await openLoadedLessonPlans();

			await fireEvent.press(
				screen.getByRole("link", {
					name: `${COLD_WAR.title}, ${COLD_WAR.subject}, ${COLD_WAR.grade}, Concluído 100%`,
				}),
			);

			expect(router.getPathname()).toBe(`/lesson-plans/${COLD_WAR.id}`);
			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
			expect(
				await screen.findByRole("header", { name: COLD_WAR.title }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("menuitem")).toBeNull();
		});

		it("opens only the menu, not the plan, when the card menu button is pressed", async () => {
			const { router } = await openLoadedLessonPlans();

			await openMenuOf(COLD_WAR);

			expect(router.getPathname()).toBe("/lesson-plans");
		});

		it("closes without doing anything on the back button", async () => {
			const { router } = await openLoadedLessonPlans();
			await openMenuOf(COLD_WAR);
			const menuTitle = screen.getByRole("header", { name: COLD_WAR.title });

			await fireEvent(modalAround(menuTitle), "requestClose");

			expect(menuTitle).not.toBeOnTheScreen();
			expect(screen.queryByRole("menuitem")).toBeNull();
			expect(router.getPathname()).toBe("/lesson-plans");
		});
	});

	describe("deletion", () => {
		it("asks for confirmation before deleting anything", async () => {
			await openLoadedLessonPlans();

			await askToDelete(COLD_WAR);

			expect(
				screen.getByText(
					`O plano “${COLD_WAR.title}” será excluído. Esta ação não pode ser desfeita.`,
				),
			).toBeOnTheScreen();
			expect(screen.queryByRole("menuitem")).toBeNull();
			expect(deleteRequests(COLD_WAR)).toHaveLength(0);
		});

		it("deletes nothing when the confirmation is canceled", async () => {
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await fireEvent.press(button("Cancelar"));

			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(deleteRequests(COLD_WAR)).toHaveLength(0);
		});

		it("shows progress while deleting and does not let the confirmation be closed", async () => {
			const deleteGate = deferred<FakeApiResponse>();
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => deleteGate.promise);
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await fireEvent.press(button("Excluir"));

			await waitFor(() => expect(button("Excluir")).toBeDisabled());
			expect(button("Excluir").props.accessibilityState).toMatchObject({
				busy: true,
			});
			await fireEvent.press(button("Cancelar"));
			expect(
				screen.getByRole("header", { name: DELETE_TITLE }),
			).toBeOnTheScreen();

			serveLessonPlans(api, [ETHICS, VARGAS_ERA]);
			await act(async () => deleteGate.resolve({ status: 204 }));
			expect(await screen.findByText(PLAN_DELETED_MESSAGE)).toBeOnTheScreen();
		});

		it("removes the plan from the list and confirms the deletion", async () => {
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () => {
				serveLessonPlans(api, [ETHICS, VARGAS_ERA]);
				return { status: 204 };
			});
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await fireEvent.press(button("Excluir"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				PLAN_DELETED_MESSAGE,
			);
			expect(card(COLD_WAR)).toBeNull();
			expect(card(ETHICS)).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(deleteRequests(COLD_WAR)).toHaveLength(1);
			expect(listRequests()).toHaveLength(2);
		});

		it("goes back to Todos when the last plan of the selected subject is deleted", async () => {
			api.on("DELETE", lessonPlanPath(VARGAS_ERA.id), () => {
				searchablePlans = [COLD_WAR, ETHICS];
				serveLessonPlans(api, searchablePlans);
				return { status: 204 };
			});
			await openLoadedLessonPlans();
			await fireEvent.press(button("História (1)"));
			await waitFor(() => expect(card(COLD_WAR)).toBeNull());
			await askToDelete(VARGAS_ERA);

			await fireEvent.press(button("Excluir"));

			expect(await screen.findByText(PLAN_DELETED_MESSAGE)).toBeOnTheScreen();
			expect(button("Todos (2)")).toBeSelected();
			expect(card(COLD_WAR)).toBeOnTheScreen();
		});

		it("explains the failure and keeps the plan in the list", async () => {
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () =>
				errorResponse(500, "INTERNAL_ERROR", DELETE_FAILED_MESSAGE),
			);
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await fireEvent.press(button("Excluir"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				DELETE_FAILED_MESSAGE,
			);
			expect(screen.queryByRole("header", { name: DELETE_TITLE })).toBeNull();
			expect(card(COLD_WAR)).toBeOnTheScreen();
			expect(screen.queryByText(PLAN_DELETED_MESSAGE)).toBeNull();
		});

		it("says there is no connection when the deletion cannot reach the API", async () => {
			api.failNetwork("DELETE", lessonPlanPath(COLD_WAR.id));
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);

			await fireEvent.press(button("Excluir"));

			const alert = await screen.findByRole("alert");
			expect(alert).toHaveTextContent(OFFLINE_MESSAGE);
			expect(alert).not.toHaveTextContent(/NETWORK_UNAVAILABLE/);
			expect(card(COLD_WAR)).toBeOnTheScreen();
		});

		it("clears the previous result when another deletion starts", async () => {
			api.on("DELETE", lessonPlanPath(COLD_WAR.id), () =>
				errorResponse(500, "INTERNAL_ERROR", DELETE_FAILED_MESSAGE),
			);
			const deleteGate = deferred<FakeApiResponse>();
			api.on("DELETE", lessonPlanPath(ETHICS.id), () => deleteGate.promise);
			await openLoadedLessonPlans();
			await askToDelete(COLD_WAR);
			await fireEvent.press(button("Excluir"));
			await screen.findByText(DELETE_FAILED_MESSAGE);

			await askToDelete(ETHICS);
			await fireEvent.press(button("Excluir"));

			await waitFor(() =>
				expect(screen.queryByText(DELETE_FAILED_MESSAGE)).toBeNull(),
			);
			await act(async () => deleteGate.resolve({ status: 204 }));
			expect(await screen.findByText(PLAN_DELETED_MESSAGE)).toBeOnTheScreen();
		});
	});

	describe("navigation", () => {
		it("opens the conversation with IARA from the create button", async () => {
			const { router } = await openLoadedLessonPlans();

			await fireEvent.press(button(CREATE_LABEL));

			expect(router.getPathname()).toBe("/lesson-plans/new");
			expect(
				await screen.findByRole("header", { name: "Criar Plano com IARA" }),
			).toBeOnTheScreen();
			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
		});

		it("opens Minhas Aulas from the shortcut, keeping the tab", async () => {
			serveLessons(api, []);
			const { router } = await openLoadedLessonPlans();

			await fireEvent.press(screen.getByRole("link", { name: "Minhas aulas" }));

			expect(router.getPathname()).toBe("/lesson-plans/lessons");
			expect(
				await screen.findByRole("header", { name: "Minhas aulas hoje" }),
			).toBeOnTheScreen();
			expect(screen.queryByText("Tela em construção.")).toBeNull();
			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
		});

		it("opens Minhas Atividades from the shortcut, keeping the tab", async () => {
			serveLessons(api, []);
			serveActivities(api, []);
			const { router } = await openLoadedLessonPlans();

			await fireEvent.press(
				screen.getByRole("link", { name: "Minhas atividades" }),
			);

			expect(router.getPathname()).toBe("/lesson-plans/activities");
			expect(
				await screen.findByRole("header", { name: "Minhas Atividades" }),
			).toBeOnTheScreen();
			expect(screen.queryByText("Tela em construção.")).toBeNull();
			expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
		});

		it("goes back to Início from the back arrow", async () => {
			const { router } = await openLoadedLessonPlans();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/");
		});
	});
});
