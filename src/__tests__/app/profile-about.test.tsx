import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import { MOCKED_CREDIT_GROUPS } from "@/mocks/about";
import { installFakeApi } from "@/test-support/fake-api";

const APP_DIRECTORY = "./src/app";
const ABOUT_URL = "/profile/about";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const SCREEN_TITLE = "Sobre o Aplicativo";

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openAbout() {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: ABOUT_URL });
	await router;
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

	it("shows the credit groups of the design, with Desenvolvedores already corrected", async () => {
		await openAbout();

		const groupTitles = screen
			.getAllByRole("header")
			.map((header) => header.props.children);

		expect(groupTitles).toEqual([
			SCREEN_TITLE,
			"Desenvolvido por:",
			"Professores e Pesquisadores envolvidos:",
			"Desenvolvedores responsáveis:",
			"Designers:",
			"Colaboração:",
		]);
	});

	it("lists the provisional names of every group", async () => {
		await openAbout();

		const provisionalNameCount = MOCKED_CREDIT_GROUPS.reduce(
			(count, { names }) => count + names.length,
			0,
		);

		expect(screen.getAllByText("Nome")).toHaveLength(provisionalNameCount);
	});

	it("goes back to Meu Perfil when opened directly by a link", async () => {
		const { router } = await openAbout();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		// Aberta por um link, a tela tem Meu Perfil por baixo na pilha (`initialRouteName`).
		expect(router.getPathname()).toBe("/profile");
	});
});
