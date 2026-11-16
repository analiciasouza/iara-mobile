import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
	within,
} from "expo-router/testing-library";

import { queryKeys } from "@/api/query-keys";
import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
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
import {
	createdVideoPlayers,
	loadVideoDuration,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";
import {
	BALANCE,
	BODY_AND_MIND,
	BREATHE,
	COVER_IMAGE,
	categoryPagePath,
	INACTIVE_CATEGORY,
	MENTAL_HEALTH,
	MINDFUL_BREAK,
	MODULE_COVER_URL,
	pagePath,
	SLEEP_WELL,
	serveWellbeing,
	VIDEO,
} from "@/test-support/wellbeing-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const PHRASE = "Cuidar de você também é parte do ensino.";
const TOPICS_TITLE = "Tópicos de saúde mental";
const NO_MODULES_MESSAGE =
	"Nenhum conteúdo de bem-estar disponível no momento.";
const NO_MODULES_IN_CATEGORY_MESSAGE = "Nenhum conteúdo nesta categoria.";
const FORBIDDEN_MESSAGE = "Você não tem acesso aos conteúdos de bem-estar.";
const FEATURED_BREATHE = "Conteúdo em destaque, Respire, 5 min, Saúde mental";
const FEATURED_BREATHE_WITHOUT_DURATION =
	"Conteúdo em destaque, Respire, Saúde mental";
const FIVE_MINUTES = 300;
const LIST_TEST_ID = "wellbeing-list";

const EMPTY_CATEGORY = {
	...BALANCE,
	id: "c1a1f6de-0000-4000-8000-000000000009",
	name: "Qualidade de vida",
};

async function openWellbeing() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: "/wellbeing",
	});
	await screen.findByRole("header", { name: "Bem-Estar" });
	return { router };
}

async function openLoadedWellbeing() {
	const opened = await openWellbeing();
	await screen.findByText(PHRASE);
	return opened;
}

async function loadFeaturedVideo() {
	await act(async () => loadVideoDuration(VIDEO.file, FIVE_MINUTES));
}

function filterChip(name: string) {
	return screen.getByRole("button", { name });
}

function moduleCard(title: string) {
	return screen.queryByRole("link", {
		name: new RegExp(`^${title}, .*Leia Mais$`),
	});
}

function featuredLink() {
	return screen.queryByRole("link", { name: /^Conteúdo em destaque/ });
}

describe("wellbeing list screen", () => {
	let api: FakeApi;

	function moduleListRequests() {
		return api.requestsTo("GET", pagePath("modules"));
	}

	beforeEach(async () => {
		api = installFakeApi();
		serveWellbeing(api);
		resetVideoPlayers();
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	describe("loading", () => {
		it("announces the loading until the modules arrive, then shows them", async () => {
			const modulesGate = deferred<FakeApiResponse>();
			api.on("GET", pagePath("modules"), () => modulesGate.promise);
			await openWellbeing();

			expect(
				await screen.findByRole("progressbar", {
					name: "Carregando conteúdos de bem-estar",
				}),
			).toBeOnTheScreen();
			expect(screen.queryByText(PHRASE)).toBeNull();

			await act(async () =>
				modulesGate.resolve({
					status: 200,
					body: { count: 1, next: null, results: [BREATHE] },
				}),
			);

			expect(await screen.findByText(PHRASE)).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();
		});
	});

	describe("with data", () => {
		it("shows the blocks of the design, with the corrected texts", async () => {
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, BALANCE],
				modules: [BREATHE, BODY_AND_MIND, SLEEP_WELL],
			});
			await openLoadedWellbeing();

			expect(
				screen.getByRole("header", { name: "Categorias" }),
			).toBeOnTheScreen();
			expect(screen.getByText(PHRASE)).toBeOnTheScreen();
			expect(
				screen.getByRole("header", { name: TOPICS_TITLE }),
			).toBeOnTheScreen();
			expect(filterChip("Equilíbrio")).toBeOnTheScreen();
		});

		it("uses the cover field as the image, and the first image of the media without it", async () => {
			serveWellbeing(api, { modules: [MINDFUL_BREAK, BREATHE, SLEEP_WELL] });
			await openLoadedWellbeing();

			// Destaque (capa em `cover`), card com a capa nas mídias e card sem capa nenhuma.
			expect(
				screen
					.getAllByTestId("expo-image", { includeHiddenElements: true })
					.map((image) => image.props.source),
			).toEqual([MODULE_COVER_URL, COVER_IMAGE.file]);
		});

		it("offers every active category as a chip, after Todos, which starts selected", async () => {
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, INACTIVE_CATEGORY, BALANCE],
			});
			await openLoadedWellbeing();

			expect(filterChip("Todos")).toBeSelected();
			expect(filterChip("Saúde mental")).not.toBeSelected();
			expect(filterChip("Equilíbrio")).not.toBeSelected();
			expect(
				screen.queryByRole("button", { name: INACTIVE_CATEGORY.name }),
			).toBeNull();
		});

		it("features the first module of the API, with its video duration and category", async () => {
			await openLoadedWellbeing();
			await loadFeaturedVideo();

			expect(
				screen.getByRole("link", { name: FEATURED_BREATHE }),
			).toBeOnTheScreen();
			expect(screen.getByText("5 min")).toBeOnTheScreen();
			expect(screen.queryByText(/meditação|–/)).toBeNull();
		});

		it("features the module without the duration until its video loads", async () => {
			await openLoadedWellbeing();

			expect(
				screen.getByRole("link", { name: FEATURED_BREATHE_WITHOUT_DURATION }),
			).toBeOnTheScreen();
			expect(screen.queryByText("5 min")).toBeNull();
		});

		it("features the module without the duration when its video does not load", async () => {
			await openLoadedWellbeing();

			await act(async () => {
				for (const player of createdVideoPlayers()) {
					player.emit("statusChange", { status: "error" });
				}
			});

			expect(
				screen.getByRole("link", { name: FEATURED_BREATHE_WITHOUT_DURATION }),
			).toBeOnTheScreen();
		});

		it("reads the duration only of the featured video, without playing it", async () => {
			await openLoadedWellbeing();

			const players = createdVideoPlayers().filter(
				(player) => player.source !== null,
			);
			expect(players.map((player) => player.source)).toEqual([VIDEO.file]);
			expect(players[0].muted).toBe(true);
			expect(players[0].play).not.toHaveBeenCalled();
		});

		it("lists the other modules as cards, without repeating the featured one", async () => {
			await openLoadedWellbeing();

			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
			expect(moduleCard("Respire")).toBeNull();
			expect(screen.getByText(BODY_AND_MIND.summary)).toBeOnTheScreen();
			expect(screen.getAllByText("Respire")).toHaveLength(1);
		});

		it("features a module without video without duration", async () => {
			serveWellbeing(api, { modules: [BODY_AND_MIND, BREATHE] });
			await openLoadedWellbeing();

			expect(
				screen.getByRole("link", {
					name: "Conteúdo em destaque, Corpo e mente, Equilíbrio",
				}),
			).toBeOnTheScreen();
			expect(screen.queryByText("5 min")).toBeNull();
		});

		it("shows a module of an inactive category without the category tag", async () => {
			const archived = {
				...BODY_AND_MIND,
				category: INACTIVE_CATEGORY.id,
			};
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, INACTIVE_CATEGORY],
				modules: [BREATHE, archived],
			});
			await openLoadedWellbeing();

			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
			expect(screen.queryByText(INACTIVE_CATEGORY.name)).toBeNull();
		});

		it("shows only the featured block when there is a single module", async () => {
			serveWellbeing(api, { modules: [BREATHE] });
			await openLoadedWellbeing();

			expect(featuredLink()).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: TOPICS_TITLE })).toBeNull();
			expect(screen.queryByText(NO_MODULES_MESSAGE)).toBeNull();
			expect(screen.queryByText(NO_MODULES_IN_CATEGORY_MESSAGE)).toBeNull();
		});

		it("loads every page of modules before showing the list", async () => {
			api.on("GET", pagePath("modules", 1), () => ({
				status: 200,
				body: {
					count: 2,
					next: "http://192.168.0.10:8000/api/v1/wellbeing/modules/?page=2",
					results: [BREATHE],
				},
			}));
			api.on("GET", pagePath("modules", 2), () => ({
				status: 200,
				body: { count: 2, next: null, results: [BODY_AND_MIND] },
			}));
			await openLoadedWellbeing();

			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
		});
	});

	describe("category filter", () => {
		it("asks the API for the modules of the pressed chip", async () => {
			await openLoadedWellbeing();

			await fireEvent.press(filterChip("Equilíbrio"));

			expect(filterChip("Equilíbrio")).toBeSelected();
			expect(filterChip("Todos")).not.toBeSelected();
			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());
			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
			expect(featuredLink()).toBeNull();
			expect(api.requestsTo("GET", categoryPagePath(BALANCE.id))).toHaveLength(
				1,
			);
			expect(moduleListRequests()).toHaveLength(1);
		});

		it("shows what the API returns for the category, without filtering it again", async () => {
			await openLoadedWellbeing();
			// O backend é quem decide o que é da categoria: o app mostra a resposta como veio.
			api.on("GET", categoryPagePath(BALANCE.id), () => ({
				status: 200,
				body: { count: 1, next: null, results: [SLEEP_WELL] },
			}));

			await fireEvent.press(filterChip("Equilíbrio"));

			await waitFor(() => expect(moduleCard("Corpo e mente")).toBeNull());
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
		});

		it("loads every page of the category", async () => {
			await openLoadedWellbeing();
			api.on("GET", categoryPagePath(MENTAL_HEALTH.id, 1), () => ({
				status: 200,
				body: {
					count: 2,
					next: `http://192.168.0.10:8000/api/v1${categoryPagePath(MENTAL_HEALTH.id, 2)}`,
					results: [BREATHE],
				},
			}));
			api.on("GET", categoryPagePath(MENTAL_HEALTH.id, 2), () => ({
				status: 200,
				body: { count: 2, next: null, results: [SLEEP_WELL] },
			}));

			await fireEvent.press(filterChip("Saúde mental"));

			await waitFor(() =>
				expect(
					api.requestsTo("GET", categoryPagePath(MENTAL_HEALTH.id, 2)),
				).toHaveLength(1),
			);
			await waitFor(() => expect(moduleCard("Corpo e mente")).toBeNull());
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
		});

		it("keeps the previous list on the screen while the category loads", async () => {
			await openLoadedWellbeing();
			const categoryGate = deferred<FakeApiResponse>();
			api.on("GET", categoryPagePath(BALANCE.id), () => categoryGate.promise);

			await fireEvent.press(filterChip("Equilíbrio"));

			expect(filterChip("Equilíbrio")).toBeSelected();
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
			expect(featuredLink()).toBeOnTheScreen();
			expect(screen.queryByRole("progressbar")).toBeNull();

			await act(async () =>
				categoryGate.resolve({
					status: 200,
					body: { count: 1, next: null, results: [BODY_AND_MIND] },
				}),
			);

			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());
			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
		});

		it("keeps the featured block when the API returns it for the category", async () => {
			await openLoadedWellbeing();

			await fireEvent.press(filterChip("Saúde mental"));

			await waitFor(() => expect(moduleCard("Corpo e mente")).toBeNull());
			expect(featuredLink()).toBeOnTheScreen();
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
		});

		it("shows everything again when Todos is pressed, from the cache", async () => {
			await openLoadedWellbeing();
			await fireEvent.press(filterChip("Equilíbrio"));
			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());

			await fireEvent.press(filterChip("Todos"));

			expect(filterChip("Todos")).toBeSelected();
			expect(featuredLink()).toBeOnTheScreen();
			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
			expect(moduleListRequests()).toHaveLength(1);
		});

		it("says that the category has no content when nothing matches", async () => {
			serveWellbeing(api, { categories: [MENTAL_HEALTH, EMPTY_CATEGORY] });
			await openLoadedWellbeing();

			await fireEvent.press(filterChip(EMPTY_CATEGORY.name));

			expect(
				await screen.findByText(NO_MODULES_IN_CATEGORY_MESSAGE),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: TOPICS_TITLE })).toBeNull();
			expect(featuredLink()).toBeNull();
			expect(filterChip("Todos")).toBeOnTheScreen();
		});

		it("shows the error of the category with retry, keeping the chips to go back", async () => {
			await openLoadedWellbeing();
			api.on("GET", categoryPagePath(BALANCE.id), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);

			await fireEvent.press(filterChip("Equilíbrio"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(filterChip("Equilíbrio")).toBeSelected();
			serveWellbeing(api);

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			await waitFor(() =>
				expect(moduleCard("Corpo e mente")).toBeOnTheScreen(),
			);
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});

		it("refreshes the selected category when pulled", async () => {
			await openLoadedWellbeing();
			await fireEvent.press(filterChip("Equilíbrio"));
			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());
			api.on("GET", categoryPagePath(BALANCE.id), () => ({
				status: 200,
				body: {
					count: 1,
					next: null,
					results: [{ ...BODY_AND_MIND, title: "Corpo em equilíbrio" }],
				},
			}));

			await fireEvent(screen.getByTestId(LIST_TEST_ID), "refresh");

			await waitFor(() =>
				expect(moduleCard("Corpo em equilíbrio")).toBeOnTheScreen(),
			);
			expect(api.requestsTo("GET", categoryPagePath(BALANCE.id))).toHaveLength(
				2,
			);
			expect(moduleListRequests()).toHaveLength(2);
			await waitFor(() =>
				expect(screen.getByTestId(LIST_TEST_ID)).toHaveProp(
					"refreshing",
					false,
				),
			);
		});

		it("falls back to Todos when the selected category is deactivated", async () => {
			await openLoadedWellbeing();
			await fireEvent.press(filterChip("Equilíbrio"));
			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());
			serveWellbeing(api, {
				categories: [MENTAL_HEALTH, { ...BALANCE, is_active: false }],
			});

			await fireEvent(screen.getByTestId(LIST_TEST_ID), "refresh");

			await waitFor(() =>
				expect(screen.queryByRole("button", { name: "Equilíbrio" })).toBeNull(),
			);
			expect(filterChip("Todos")).toBeSelected();
			await waitFor(() => expect(moduleCard("Durma bem")).toBeOnTheScreen());
		});
	});

	describe("empty", () => {
		it("says there is no content, keeping the categories on the screen", async () => {
			serveWellbeing(api, { modules: [] });
			await openLoadedWellbeing();

			expect(screen.getByText(NO_MODULES_MESSAGE)).toBeOnTheScreen();
			expect(featuredLink()).toBeNull();
			expect(screen.queryByRole("header", { name: TOPICS_TITLE })).toBeNull();
			expect(filterChip("Saúde mental")).toBeOnTheScreen();
		});

		it("shows only Todos when there is no active category either", async () => {
			serveWellbeing(api, { modules: [], categories: [INACTIVE_CATEGORY] });
			await openLoadedWellbeing();

			expect(screen.getAllByRole("button", { selected: true })).toHaveLength(1);
			expect(filterChip("Todos")).toBeSelected();
		});
	});

	describe("error", () => {
		it("shows the backend message and loads the list when the retry works", async () => {
			api.on("GET", pagePath("modules"), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openWellbeing();
			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(screen.queryByText(PHRASE)).toBeNull();
			serveWellbeing(api);

			await fireEvent.press(
				screen.getByRole("button", { name: "Tentar novamente" }),
			);

			expect(await screen.findByText(PHRASE)).toBeOnTheScreen();
			expect(screen.queryByText(FORBIDDEN_MESSAGE)).toBeNull();
		});

		it("is an error too when only the categories fail", async () => {
			api.on("GET", pagePath("categories"), () =>
				errorResponse(403, "FORBIDDEN", FORBIDDEN_MESSAGE),
			);
			await openWellbeing();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				FORBIDDEN_MESSAGE,
			);
			expect(screen.queryByText(PHRASE)).toBeNull();
		});

		it("never shows the error code or the status", async () => {
			api.on("GET", pagePath("modules"), () => ({ status: 403, body: "nope" }));
			await openWellbeing();

			const alert = await screen.findByRole("alert");

			expect(alert).not.toHaveTextContent(/403|UNEXPECTED_RESPONSE|FORBIDDEN/);
		});
	});

	describe("offline", () => {
		it("says there is no connection when nothing is cached, without calling the API", async () => {
			onlineManager.setOnline(false);
			await openWellbeing();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(moduleListRequests()).toHaveLength(0);
		});

		it("loads the list by itself when the connection comes back", async () => {
			onlineManager.setOnline(false);
			await openWellbeing();
			await screen.findByRole("alert");

			await act(async () => onlineManager.setOnline(true));

			expect(await screen.findByText(PHRASE)).toBeOnTheScreen();
		});

		it("opens the cached list with the notice that it may be outdated", async () => {
			queryClient.setQueryData(queryKeys.wellbeingCategories, [MENTAL_HEALTH]);
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [
				BREATHE,
				SLEEP_WELL,
			]);
			onlineManager.setOnline(false);
			await openLoadedWellbeing();

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(featuredLink()).toBeOnTheScreen();
			expect(moduleCard("Durma bem")).toBeOnTheScreen();
			expect(moduleListRequests()).toHaveLength(0);
		});

		it("says there is no connection for a category never loaded, keeping the chips to go back", async () => {
			await openLoadedWellbeing();
			await act(async () => onlineManager.setOnline(false));

			await fireEvent.press(filterChip("Equilíbrio"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(moduleCard("Durma bem")).toBeNull();
			expect(api.requestsTo("GET", categoryPagePath(BALANCE.id))).toHaveLength(
				0,
			);

			await fireEvent.press(filterChip("Todos"));

			expect(moduleCard("Durma bem")).toBeOnTheScreen();
			expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull();
		});

		it("opens a category already loaded from the cache, with the notice", async () => {
			await openLoadedWellbeing();
			await fireEvent.press(filterChip("Equilíbrio"));
			await waitFor(() => expect(moduleCard("Durma bem")).toBeNull());
			await fireEvent.press(filterChip("Todos"));
			await act(async () => onlineManager.setOnline(false));

			await fireEvent.press(filterChip("Equilíbrio"));

			expect(moduleCard("Corpo e mente")).toBeOnTheScreen();
			expect(moduleCard("Durma bem")).toBeNull();
			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
			expect(api.requestsTo("GET", categoryPagePath(BALANCE.id))).toHaveLength(
				1,
			);
		});

		it("does not start a refresh that could never finish", async () => {
			queryClient.setQueryData(queryKeys.wellbeingCategories, [MENTAL_HEALTH]);
			queryClient.setQueryData(queryKeys.wellbeingModulesList(null), [BREATHE]);
			onlineManager.setOnline(false);
			await openLoadedWellbeing();

			await fireEvent(screen.getByTestId(LIST_TEST_ID), "refresh");

			expect(screen.getByTestId(LIST_TEST_ID)).toHaveProp("refreshing", false);
			expect(moduleListRequests()).toHaveLength(0);
		});
	});

	describe("pull to refresh", () => {
		it("asks the API again and shows what changed", async () => {
			await openLoadedWellbeing();
			serveWellbeing(api, {
				modules: [BREATHE, { ...SLEEP_WELL, title: "Sono reparador" }],
			});

			await fireEvent(screen.getByTestId(LIST_TEST_ID), "refresh");

			await waitFor(() =>
				expect(moduleCard("Sono reparador")).toBeOnTheScreen(),
			);
			expect(moduleCard("Corpo e mente")).toBeNull();
			await waitFor(() =>
				expect(screen.getByTestId(LIST_TEST_ID)).toHaveProp(
					"refreshing",
					false,
				),
			);
		});
	});

	describe("navigation", () => {
		it("opens the detail of the featured module, keeping the Bem-Estar tab selected", async () => {
			const { router } = await openLoadedWellbeing();
			await loadFeaturedVideo();

			await fireEvent.press(
				screen.getByRole("link", { name: FEATURED_BREATHE }),
			);

			expect(router.getPathname()).toBe(`/wellbeing/${BREATHE.id}`);
			expect(
				screen
					.getAllByRole("tab", { selected: true })
					.map((tab) => tab.props.accessibilityLabel),
			).toEqual(["Bem-Estar"]);
		});

		it("opens the detail of a card from its Leia Mais", async () => {
			const { router } = await openLoadedWellbeing();
			const card = moduleCard("Corpo e mente");

			await fireEvent.press(
				within(card as NonNullable<typeof card>).getByText("Leia Mais"),
			);

			expect(router.getPathname()).toBe(`/wellbeing/${BODY_AND_MIND.id}`);
		});

		it("opens the detail of a card pressed outside its Leia Mais", async () => {
			const { router } = await openLoadedWellbeing();
			const card = moduleCard("Corpo e mente");

			await fireEvent.press(
				within(card as NonNullable<typeof card>).getByText("Corpo e mente"),
			);

			expect(router.getPathname()).toBe(`/wellbeing/${BODY_AND_MIND.id}`);
		});

		it("goes back to Início from the back arrow", async () => {
			const { router } = await openLoadedWellbeing();

			await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

			expect(router.getPathname()).toBe("/");
		});
	});
});
