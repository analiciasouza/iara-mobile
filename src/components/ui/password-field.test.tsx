import { fireEvent, render, screen } from "@testing-library/react-native";

import { PasswordField } from "./password-field";

const LABEL = "Digite sua senha";

describe("PasswordField", () => {
	it("hides the password by default and offers to show it", async () => {
		await render(<PasswordField label={LABEL} value="segredo" />);

		expect(screen.getByLabelText(LABEL)).toHaveProp("secureTextEntry", true);
		expect(
			screen.getByRole("button", { name: "Mostrar senha" }),
		).toBeOnTheScreen();
		expect(
			screen.queryByRole("button", { name: "Ocultar senha" }),
		).not.toBeOnTheScreen();
	});

	it("shows the password and offers to hide it after the eye is pressed", async () => {
		await render(<PasswordField label={LABEL} value="segredo" />);

		await fireEvent.press(
			screen.getByRole("button", { name: "Mostrar senha" }),
		);

		expect(screen.getByLabelText(LABEL)).toHaveProp("secureTextEntry", false);
		expect(
			screen.getByRole("button", { name: "Ocultar senha" }),
		).toBeOnTheScreen();
		expect(
			screen.queryByRole("button", { name: "Mostrar senha" }),
		).not.toBeOnTheScreen();
	});

	it("hides the password again on the second press", async () => {
		await render(<PasswordField label={LABEL} value="segredo" />);

		await fireEvent.press(
			screen.getByRole("button", { name: "Mostrar senha" }),
		);
		await fireEvent.press(
			screen.getByRole("button", { name: "Ocultar senha" }),
		);

		expect(screen.getByLabelText(LABEL)).toHaveProp("secureTextEntry", true);
		expect(
			screen.getByRole("button", { name: "Mostrar senha" }),
		).toBeOnTheScreen();
	});

	it("keeps what was typed when the visibility changes", async () => {
		await render(<PasswordField label={LABEL} value="segredo" />);

		await fireEvent.press(
			screen.getByRole("button", { name: "Mostrar senha" }),
		);

		expect(screen.getByDisplayValue("segredo")).toBeOnTheScreen();
	});

	it("turns off auto capitalization and auto correction by default", async () => {
		await render(<PasswordField label={LABEL} />);

		const input = screen.getByLabelText(LABEL);

		expect(input).toHaveProp("autoCapitalize", "none");
		expect(input).toHaveProp("autoCorrect", false);
	});

	it("reports what the user types", async () => {
		const onChangeText = jest.fn();
		await render(
			<PasswordField label={LABEL} value="" onChangeText={onChangeText} />,
		);

		await fireEvent.changeText(screen.getByLabelText(LABEL), "Nova#Senha1");

		expect(onChangeText).toHaveBeenCalledWith("Nova#Senha1");
	});

	it("shows label, required mark and error like the text field", async () => {
		await render(
			<PasswordField label={LABEL} required error="Informe a senha" />,
		);

		expect(screen.getByLabelText(`${LABEL}, obrigatório`)).toHaveProp(
			"accessibilityHint",
			"Informe a senha",
		);
		expect(
			screen.getByRole("alert", { name: "Informe a senha" }),
		).toBeOnTheScreen();
	});

	it("uses the filled box of the login screen when asked", async () => {
		await render(<PasswordField label={LABEL} variant="filled" />);

		const box = screen.getByLabelText(LABEL).parent;

		expect(String(box?.props.className).split(" ")).toContain(
			"bg-surface-input",
		);
	});
});
