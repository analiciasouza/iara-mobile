import { fireEvent, render, screen } from "@testing-library/react-native";
import { Colors, type ColorToken } from "@/constants/theme";

import { Button, type ButtonVariant } from "./button";

type VariantExpectation = {
	variant: ButtonVariant;
	containerClasses: string[];
	labelClass: string;
	contentColor: ColorToken;
};

const VARIANTS: VariantExpectation[] = [
	{
		variant: "primary",
		containerClasses: ["bg-primary"],
		labelClass: "text-on-primary",
		contentColor: "on-primary",
	},
	{
		variant: "outline",
		containerClasses: ["border", "border-primary"],
		labelClass: "text-primary",
		contentColor: "primary",
	},
	{
		variant: "destructive",
		containerClasses: ["bg-destructive"],
		labelClass: "text-on-primary",
		contentColor: "on-primary",
	},
	{
		variant: "destructive-outline",
		containerClasses: ["border", "border-destructive"],
		labelClass: "text-destructive",
		contentColor: "destructive",
	},
	{
		variant: "neutral",
		containerClasses: ["bg-neutral"],
		labelClass: "text-on-primary",
		contentColor: "on-primary",
	},
	{
		variant: "inverse",
		containerClasses: ["bg-background"],
		labelClass: "text-primary-dark",
		contentColor: "primary-dark",
	},
	{
		variant: "text",
		containerClasses: [],
		labelClass: "text-primary",
		contentColor: "primary",
	},
];

const BACKGROUND_CLASS = /^bg-/;
const PROGRESS_INDICATOR_HOST = "ActivityIndicator";

type HostElement = ReturnType<typeof screen.getByRole>;

// O indicador não tem papel nem texto: é o único conteúdo do botão enquanto ele carrega.
function progressIndicatorOf(button: HostElement) {
	const [content] = button.children;
	return typeof content === "string" ? null : content;
}

function classesOf(element: HostElement) {
	return String(element.props.className).split(" ").filter(Boolean);
}

describe("Button", () => {
	it("is a button named by its label", async () => {
		await render(<Button label="Entrar" onPress={jest.fn()} />);

		expect(screen.getByRole("button", { name: "Entrar" })).toBeOnTheScreen();
		expect(screen.getByText("Entrar")).toBeOnTheScreen();
	});

	it("calls the action when pressed", async () => {
		const onPress = jest.fn();
		await render(<Button label="Entrar" onPress={onPress} />);

		await fireEvent.press(screen.getByRole("button", { name: "Entrar" }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("is an enabled, idle pill as tall as the button token by default", async () => {
		await render(<Button label="Entrar" onPress={jest.fn()} />);

		const button = screen.getByRole("button", { name: "Entrar" });

		expect(button).toBeEnabled();
		expect(button).not.toBeBusy();
		expect(classesOf(button)).toEqual(
			expect.arrayContaining(["min-h-button", "rounded-full", "self-stretch"]),
		);
	});

	it("uses the primary variant when none is given", async () => {
		await render(<Button label="Entrar" onPress={jest.fn()} />);

		expect(classesOf(screen.getByRole("button"))).toContain("bg-primary");
		expect(classesOf(screen.getByText("Entrar"))).toContain("text-on-primary");
	});

	it.each(VARIANTS)(
		"draws the $variant variant with its own tokens",
		async ({ variant, containerClasses, labelClass }) => {
			await render(
				<Button label="Salvar" variant={variant} onPress={jest.fn()} />,
			);

			const buttonClasses = classesOf(screen.getByRole("button"));
			const variantClasses = buttonClasses.filter(
				(className) =>
					BACKGROUND_CLASS.test(className) || className.startsWith("border"),
			);

			expect(variantClasses).toEqual(containerClasses);
			expect(classesOf(screen.getByText("Salvar"))).toEqual(
				expect.arrayContaining([
					labelClass,
					"font-sans-semibold",
					"text-button",
				]),
			);
		},
	);

	it("exposes the disabled state and ignores the press when disabled", async () => {
		const onPress = jest.fn();
		await render(<Button label="Entrar" onPress={onPress} disabled />);

		const button = screen.getByRole("button", {
			name: "Entrar",
			disabled: true,
		});
		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(button).not.toBeBusy();
		expect(onPress).not.toHaveBeenCalled();
	});

	it("shows progress instead of the label while loading, keeping its name", async () => {
		await render(<Button label="Entrar" onPress={jest.fn()} loading />);

		const button = screen.getByRole("button", { name: "Entrar", busy: true });

		expect(button).toBeBusy();
		expect(screen.queryByText("Entrar")).not.toBeOnTheScreen();
		expect(progressIndicatorOf(button)?.type).toBe(PROGRESS_INDICATOR_HOST);
	});

	it("ignores the press and reports itself disabled while loading", async () => {
		const onPress = jest.fn();
		await render(<Button label="Entrar" onPress={onPress} loading />);

		const button = screen.getByRole("button", { name: "Entrar" });
		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(onPress).not.toHaveBeenCalled();
	});

	it.each(VARIANTS)(
		"draws the progress of the $variant variant in the color of its label",
		async ({ variant, contentColor }) => {
			await render(
				<Button label="Salvar" variant={variant} onPress={jest.fn()} loading />,
			);

			const indicator = progressIndicatorOf(screen.getByRole("button"));

			expect(indicator?.type).toBe(PROGRESS_INDICATOR_HOST);
			expect(indicator?.props.color).toBe(Colors[contentColor]);
		},
	);
});
