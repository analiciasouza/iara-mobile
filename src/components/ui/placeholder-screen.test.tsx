import { render, screen } from "@testing-library/react-native";

import { PlaceholderScreen } from "./placeholder-screen";

describe("PlaceholderScreen", () => {
	it("shows the given title as the screen header", async () => {
		await render(<PlaceholderScreen title="Agenda" />);

		expect(screen.getByRole("header", { name: "Agenda" })).toBeOnTheScreen();
	});

	it("tells the user the screen is not ready yet", async () => {
		await render(<PlaceholderScreen title="Agenda" />);

		expect(screen.getByText("Tela em construção.")).toBeOnTheScreen();
	});
});
