import { render, screen } from "@testing-library/react-native";

import { SectionTitle } from "./section-title";

describe("SectionTitle", () => {
	it("shows the title as a heading", async () => {
		await render(<SectionTitle title="Planos recentes" />);

		expect(
			screen.getByRole("header", { name: "Planos recentes" }),
		).toBeOnTheScreen();
	});

	it("uses the title text style in the main text color", async () => {
		await render(<SectionTitle title="Minhas atividades" />);

		const titleClasses = String(
			screen.getByText("Minhas atividades").props.className,
		).split(" ");

		expect(titleClasses).toEqual(
			expect.arrayContaining(["font-sans-semibold", "text-title", "text-text"]),
		);
	});
});
