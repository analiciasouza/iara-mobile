import AsyncStorage from "@react-native-async-storage/async-storage";
import { router as appRouter, type Href } from "expo-router";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import { installFakeApi } from "@/test-support/fake-api";

const APP_DIRECTORY = "./src/app";
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana@escola.br",
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const LESSON_ID = "ee000000-0000-4000-8000-000000000001";
const MODULE_ID = "aa000000-0000-4000-8000-000000000001";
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

async function openApp(initialUrl?: string) {
	const router = await renderRouter(APP_DIRECTORY, { initialUrl });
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
			const router = await renderRouter(APP_DIRECTORY);
			await screen.findAllByRole("tab");

			await fireEvent.press(screen.getByRole("tab", { name: label }));

			expect(screen.getByRole("header", { name: header })).toBeOnTheScreen();
			expect(selectedTabLabels()).toEqual([label]);
			expect(router.getPathname()).toBe(pathname);
			expect(router.getSegments()).toEqual(segments);
		},
	);

	it("goes back to Início when its tab is pressed from another tab", async () => {
		const router = await renderRouter(APP_DIRECTORY, {
			initialUrl: "/profile",
		});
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

	describe("pressing the tab that is already selected", () => {
		// As telas de segundo nível buscam dados: o backend de mentira responde só à sessão, e o
		// resto falha, o que basta para a navegação.
		beforeEach(() => {
			const api = installFakeApi();
			api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		});

		afterEach(async () => {
			await cleanup();
			// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
			// temporizador de descarte pendurado e o Jest não termina.
			await queryClient.cancelQueries();
			queryClient.clear();
			await AsyncStorage.clear();
			jest.useRealTimers();
		});

		async function openAppAt(initialUrl: string) {
			const router = await renderRouter(APP_DIRECTORY, { initialUrl });
			await screen.findAllByRole("tab");
			return router;
		}

		async function openScreen(href: Href) {
			await act(async () => appRouter.push(href));
		}

		async function pressTab(label: string) {
			await fireEvent.press(screen.getByRole("tab", { name: label }));
			// A pilha nativa só reage ao toque no quadro seguinte (`requestAnimationFrame`): o relógio
			// falso do `renderRouter` precisa andar para ela ter a chance de agir.
			await act(async () => jest.runOnlyPendingTimers());
		}

		it.each([
			{
				label: "Planos de Aula",
				root: "/lesson-plans",
				path: ["/lesson-plans/lessons", "/lesson-plans/lessons/new"],
			},
			{
				label: "Planos de Aula",
				root: "/lesson-plans",
				path: ["/lesson-plans/activities"],
			},
			{
				label: "Bem-Estar",
				root: "/wellbeing",
				path: [`/wellbeing/${MODULE_ID}`],
			},
			{
				label: "Perfil",
				root: "/profile",
				path: ["/profile/settings", "/profile/about"],
			},
			{ label: "Início", root: "/", path: ["/enable-reminders"] },
		])(
			"goes back from $path to $root, opened inside the $label tab",
			async ({ label, root, path }) => {
				const router = await openAppAt(root);
				for (const href of path) {
					await openScreen(href as Href);
				}

				await pressTab(label);

				expect(router.getPathname()).toBe(root);
				expect(selectedTabLabels()).toEqual([label]);
			},
		);

		// Aberta a partir de outra aba, a tela entra sozinha na pilha da aba de destino: não há
		// primeira tela por baixo dela para a pilha voltar.
		it.each([
			{
				from: "/",
				href: "/lesson-plans/new",
				label: "Planos de Aula",
				root: "/lesson-plans",
			},
			{
				from: "/schedule",
				href: `/lesson-plans/lessons/${LESSON_ID}`,
				label: "Planos de Aula",
				root: "/lesson-plans",
			},
			{
				from: "/",
				href: `/wellbeing/${MODULE_ID}`,
				label: "Bem-Estar",
				root: "/wellbeing",
			},
			{
				from: "/profile",
				href: "/enable-reminders",
				label: "Início",
				root: "/",
			},
		])(
			"goes back from $href to $root when it was opened from $from",
			async ({ from, href, label, root }) => {
				const router = await openAppAt(from);
				await openScreen(href as Href);
				expect(selectedTabLabels()).toEqual([label]);

				await pressTab(label);

				expect(router.getPathname()).toBe(root);
				expect(selectedTabLabels()).toEqual([label]);
			},
		);

		it("shows the first screen of the tab after going back to it", async () => {
			await openAppAt("/");
			await openScreen("/lesson-plans/new");

			await pressTab("Planos de Aula");

			expect(
				screen.getByRole("header", { name: "Planos de Aula" }),
			).toBeOnTheScreen();
		});

		it("stays on the first screen of the tab when it is already there", async () => {
			const router = await openAppAt("/lesson-plans");

			await pressTab("Planos de Aula");

			expect(router.getPathname()).toBe("/lesson-plans");
			expect(
				screen.getByRole("header", { name: "Planos de Aula" }),
			).toBeOnTheScreen();
		});
	});
});
