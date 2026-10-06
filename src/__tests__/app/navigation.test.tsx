import { renderRouter, screen } from "expo-router/testing-library";

const APP_DIRECTORY = "./src/app";

// Com a Testing Library 14 o `renderRouter` devolve uma promise, e é nela que o Expo Router
// pendura `getPathname` e `getSegments`: por isso o retorno é guardado antes do `await`.
async function openApp(initialUrl?: string) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	return { pathname: router.getPathname(), segments: router.getSegments() };
}

describe("app navigation", () => {
	it("opens on the home screen of the (app) group", async () => {
		const route = await openApp();

		expect(screen.getByRole("header", { name: "Início" })).toBeOnTheScreen();
		expect(route).toEqual({ pathname: "/", segments: ["(app)"] });
	});

	it("opens the login screen of the (auth) group at /login", async () => {
		const route = await openApp("/login");

		expect(screen.getByRole("header", { name: "Entrar" })).toBeOnTheScreen();
		expect(route).toEqual({
			pathname: "/login",
			segments: ["(auth)", "login"],
		});
	});
});
