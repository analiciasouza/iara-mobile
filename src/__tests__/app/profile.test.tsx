import { fireEvent, renderRouter, screen } from "expo-router/testing-library";

import ProfileScreen from "@/app/(app)/profile/index";

const APP_DIRECTORY = "./src/app";

describe("profile tab (provisional component showcase)", () => {
	it("shows the component showcase", async () => {
		await renderRouter(APP_DIRECTORY, { initialUrl: "/profile" });

		expect(
			screen.getByRole("header", { name: "Componentes" }),
		).toBeOnTheScreen();
		expect(screen.getByRole("header", { name: "Botões" })).toBeOnTheScreen();
	});

	it("goes back to the Início tab when the back arrow is pressed inside the tabs", async () => {
		const router = renderRouter(APP_DIRECTORY, { initialUrl: "/profile" });
		await router;

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/");
		expect(screen.getByRole("header", { name: "Início" })).toBeOnTheScreen();
	});

	it("stays where it is when the back arrow is pressed with nowhere to go back to", async () => {
		// Dentro das abas sempre há a aba inicial para onde voltar; sozinha, a tela não tem.
		const router = renderRouter({ index: ProfileScreen });
		await router;

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/");
		expect(
			screen.getByRole("header", { name: "Componentes" }),
		).toBeOnTheScreen();
	});
});
