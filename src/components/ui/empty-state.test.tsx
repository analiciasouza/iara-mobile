import { fireEvent, render, screen } from "@testing-library/react-native";

import { EmptyState } from "./empty-state";

const MESSAGE = "Nenhuma aula esta semana";

describe("EmptyState", () => {
	it("shows the message in the body text style", async () => {
		await render(<EmptyState message={MESSAGE} />);

		expect(
			String(screen.getByText(MESSAGE).props.className).split(" "),
		).toEqual(expect.arrayContaining(["font-sans", "text-body", "text-text"]));
	});

	it("has no button when no action is given", async () => {
		await render(<EmptyState message={MESSAGE} />);

		expect(screen.queryByRole("button")).not.toBeOnTheScreen();
	});

	it("offers the action as a primary button", async () => {
		await render(
			<EmptyState
				message={MESSAGE}
				action={{ label: "Cadastrar aula", onPress: jest.fn() }}
			/>,
		);

		const button = screen.getByRole("button", { name: "Cadastrar aula" });

		expect(String(button.props.className).split(" ")).toContain("bg-primary");
	});

	it("calls the action when the button is pressed", async () => {
		const onPress = jest.fn();
		await render(
			<EmptyState
				message={MESSAGE}
				action={{ label: "Cadastrar aula", onPress }}
			/>,
		);

		await fireEvent.press(
			screen.getByRole("button", { name: "Cadastrar aula" }),
		);

		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
