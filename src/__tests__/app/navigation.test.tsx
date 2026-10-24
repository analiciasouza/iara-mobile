import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";

const APP_DIRECTORY = "./src/app";
// O Início não tem título de tela: quem o identifica é a saudação, com ou sem o nome.
const HOME_GREETING = /^Olá/;
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };

// `header` é o título da tela que a aba abre: a saudação no Início e "Meu Perfil" no Perfil.
const TABS = [
	{
		label: "Início",
		header: HOME_GREETING,
		pathname: "/",
		segments: ["(app)", "(home)"],
	},
	{
		label: "Planos de Aula",
		header: "Planos de Aula",
		pathname: "/lesson-plans",
		segments: ["(app)", "lesson-plans"],
	},
	{
		label: "Agenda",
		header: "Agenda",
		pathname: "/schedule",
		segments: ["(app)", "schedule"],
	},
	{
		label: "Bem-Estar",
		header: "Bem-Estar",
		pathname: "/wellbeing",
		segments: ["(app)", "wellbeing"],
	},
	{
		label: "Perfil",
		header: "Meu Perfil",
		pathname: "/profile",
		segments: ["(app)", "profile"],
	},
];
const SECOND_LEVEL_TABS = TABS.filter(({ pathname }) => pathname !== "/");

function tabLabels() {
	return screen.getAllByRole("tab").map((tab) => tab.props.accessibilityLabel);
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

// Com a Testing Library 14 o `renderRouter` devolve uma promise, e é nela que o Expo Router
// pendura `getPathname` e `getSegments`: por isso o retorno é guardado antes do `await`.
async function openApp(initialUrl?: string) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	// A primeira tela só aparece depois de a sessão ser lida do aparelho.
	await screen.findAllByRole("header");
	return { pathname: router.getPathname(), segments: router.getSegments() };
}

describe("app navigation", () => {
	// As abas só existem para quem tem sessão: o auth gate do layout raiz barra o resto.
	beforeEach(async () => {
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		await clearTokenPair();
	});

	it("opens on the home screen of the (app) group", async () => {
		const route = await openApp();

		expect(
			screen.getByRole("header", { name: HOME_GREETING }),
		).toBeOnTheScreen();
		expect(route).toEqual({ pathname: "/", segments: ["(app)", "(home)"] });
	});

	it("opens the login screen of the (auth) group at /login without a session", async () => {
		await clearTokenPair();

		const route = await openApp("/login");

		expect(screen.getByRole("header", { name: "Bem-Vindo" })).toBeOnTheScreen();
		expect(route).toEqual({
			pathname: "/login",
			segments: ["(auth)", "login"],
		});
	});

	it("shows the five tabs in the order of the design", async () => {
		await openApp();

		expect(tabLabels()).toEqual(TABS.map(({ label }) => label));
	});

	it("starts with the Início tab selected", async () => {
		await openApp();

		expect(selectedTabLabels()).toEqual(["Início"]);
	});

	it.each(SECOND_LEVEL_TABS)(
		"opens the $label screen when its tab is pressed",
		async ({ label, header, pathname, segments }) => {
			const router = renderRouter(APP_DIRECTORY);
			await router;
			await screen.findAllByRole("tab");

			await fireEvent.press(screen.getByRole("tab", { name: label }));

			expect(screen.getByRole("header", { name: header })).toBeOnTheScreen();
			expect(selectedTabLabels()).toEqual([label]);
			expect(router.getPathname()).toBe(pathname);
			expect(router.getSegments()).toEqual(segments);
		},
	);

	it("goes back to Início when its tab is pressed from another tab", async () => {
		const router = renderRouter(APP_DIRECTORY, { initialUrl: "/profile" });
		await router;
		await screen.findAllByRole("tab");

		await fireEvent.press(screen.getByRole("tab", { name: "Início" }));

		expect(
			screen.getByRole("header", { name: HOME_GREETING }),
		).toBeOnTheScreen();
		expect(selectedTabLabels()).toEqual(["Início"]);
		expect(router.getPathname()).toBe("/");
	});

	it.each(SECOND_LEVEL_TABS)(
		"opens at $pathname with the $label tab selected",
		async ({ label, header, pathname, segments }) => {
			const route = await openApp(pathname);

			expect(screen.getByRole("header", { name: header })).toBeOnTheScreen();
			expect(selectedTabLabels()).toEqual([label]);
			expect(route).toEqual({ pathname, segments });
		},
	);

	it("shows no tab bar on the login screen", async () => {
		await clearTokenPair();

		await openApp("/login");

		expect(screen.queryAllByRole("tab")).toHaveLength(0);
	});
});
