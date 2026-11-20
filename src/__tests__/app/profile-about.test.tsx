import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import { installFakeApi } from "@/test-support/fake-api";

const APP_DIRECTORY = "./src/app";
const ABOUT_URL = "/profile/about";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const SCREEN_TITLE = "Sobre o Aplicativo";

async function openAbout() {
	const router = await renderRouter(APP_DIRECTORY, { initialUrl: ABOUT_URL });
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

describe("about screen", () => {
	beforeEach(async () => {
		installFakeApi();
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		// Meu Perfil, por baixo na pilha, busca dados: a busca é encerrada antes de o cache ser limpo.
		await queryClient.cancelQueries();
		queryClient.clear();
		await clearTokenPair();
	});

	it("says who developed the app", async () => {
		await openAbout();

		expect(
			screen.getByRole("header", { name: "Desenvolvido por:" }),
		).toBeOnTheScreen();
		expect(screen.getByText("CESMAC/CITEC")).toBeOnTheScreen();
	});

	it("shows only the credit groups with names, with Desenvolvedores already corrected", async () => {
		await openAbout();

		const groupTitles = screen
			.getAllByRole("header")
			.map((header) => header.props.children);

		expect(groupTitles).toEqual([
			SCREEN_TITLE,
			"Desenvolvido por:",
			"Professores e Pesquisadores envolvidos:",
			"Desenvolvedores responsáveis:",
		]);
		expect(screen.queryByText(/Designers/)).not.toBeOnTheScreen();
		expect(screen.queryByText(/Colaboração/)).not.toBeOnTheScreen();
	});

	it("lists the real names of every group", async () => {
		await openAbout();

		for (const name of [
			"Wagner Palmeira",
			"Vinicius Cursino",
			"Ana Lícia de Souza Bispo",
			"Marcela do Nascimento Lima",
		]) {
			expect(screen.getByText(name)).toBeOnTheScreen();
		}
		expect(screen.queryByText("Nome")).not.toBeOnTheScreen();
	});

	it("goes back to Meu Perfil when opened directly by a link", async () => {
		const { router } = await openAbout();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		// Aberta por um link, a tela tem Meu Perfil por baixo na pilha (`initialRouteName`).
		expect(router.getPathname()).toBe("/profile");
	});
});
