import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform, Text } from "react-native";

import {
	FIELD_BOX_CLASS,
	FieldShell,
	fieldAccessibilityProps,
} from "./field-shell";

function classesOf(className: string) {
	return className.split(" ");
}

describe("fieldAccessibilityProps", () => {
	it("uses the label alone for a plain field", () => {
		expect(fieldAccessibilityProps({ label: "Turma" })).toEqual({
			accessibilityLabel: "Turma",
			accessibilityHint: undefined,
		});
	});

	it("says in words that the field is required", () => {
		const { accessibilityLabel } = fieldAccessibilityProps({
			label: "Turma",
			required: true,
		});

		expect(accessibilityLabel).toBe("Turma, obrigatório");
	});

	it("says in words that the field is optional", () => {
		const { accessibilityLabel } = fieldAccessibilityProps({
			label: "Descrição",
			optional: true,
		});

		expect(accessibilityLabel).toBe("Descrição, opcional");
	});

	it("carries the error message as the hint read with the field", () => {
		const { accessibilityHint } = fieldAccessibilityProps({
			label: "Turma",
			error: "Informe a turma",
		});

		expect(accessibilityHint).toBe("Informe a turma");
	});

	it("carries the helper text as the hint when there is no error", () => {
		const { accessibilityHint } = fieldAccessibilityProps({
			label: "Lembrar",
			helperText: "Lembrete desativado",
		});

		expect(accessibilityHint).toBe("Lembrete desativado");
	});

	it("reads the error before the helper text", () => {
		const { accessibilityHint } = fieldAccessibilityProps({
			label: "Lembrar",
			error: "Escolha quando lembrar",
			helperText: "Lembrete desativado",
		});

		expect(accessibilityHint).toBe(
			"Escolha quando lembrar. Lembrete desativado",
		);
	});
});

describe("FIELD_BOX_CLASS", () => {
	it("draws the outlined box on the background color with the border token", () => {
		expect(classesOf(FIELD_BOX_CLASS.outlined)).toEqual(
			expect.arrayContaining([
				"min-h-field",
				"rounded-field",
				"border",
				"border-border",
				"bg-background",
			]),
		);
	});

	it("draws the filled box on the input surface, without border", () => {
		const filledClasses = classesOf(FIELD_BOX_CLASS.filled);

		expect(filledClasses).toEqual(
			expect.arrayContaining([
				"min-h-field",
				"rounded-field",
				"bg-surface-input",
			]),
		);
		expect(filledClasses).not.toContain("border");
	});
});

describe("FieldShell", () => {
	// O preset do React Native já entrega `announceForAccessibility` como mock.
	const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);

	// O ambiente de teste pode montar o efeito mais de uma vez: o que importa é quais
	// mensagens foram anunciadas, e em que ordem.
	function announcedMessages() {
		const messages = announce.mock.calls.map(([message]) => message);
		return messages.filter(
			(message, index) => index === 0 || message !== messages[index - 1],
		);
	}

	beforeEach(() => {
		announce.mockClear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the label above the control", async () => {
		await render(
			<FieldShell label="Turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.getByText("Turma")).toBeOnTheScreen();
		expect(screen.getByText("controle")).toBeOnTheScreen();
	});

	it("keeps the visible label out of the accessibility tree, since the control announces it", async () => {
		await render(
			<FieldShell label="Turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		const label = screen.getByText("Turma");

		expect(label).toHaveProp("accessible", false);
		expect(label).toHaveProp("importantForAccessibility", "no");
	});

	it("shows the helper text below the control in the muted color, left to the control to announce", async () => {
		await render(
			<FieldShell label="Lembrar" helperText="Lembrete desativado">
				<Text>controle</Text>
			</FieldShell>,
		);

		const helper = screen.getByText("Lembrete desativado");

		expect(helper).toHaveProp("accessible", false);
		expect(helper).toHaveProp("importantForAccessibility", "no");
		expect(classesOf(helper.props.className)).toContain("text-text-muted");
	});

	it("shows no helper text by default", async () => {
		await render(
			<FieldShell label="Lembrar">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.queryByText("Lembrete desativado")).toBeNull();
	});

	it("hides the visible label when asked, keeping the error below the control", async () => {
		await render(
			<FieldShell label="Turma" labelHidden error="Informe a turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.queryByText("Turma")).toBeNull();
		expect(screen.getByText("controle")).toBeOnTheScreen();
		expect(
			screen.getByRole("alert", { name: "Informe a turma" }),
		).toBeOnTheScreen();
	});

	it("marks a required field with an asterisk in the error color", async () => {
		await render(
			<FieldShell label="Turma" required>
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.getByText("Turma *")).toBeOnTheScreen();
		expect(screen.getByText(" *")).toHaveProp("className", "text-error");
	});

	it("shows no asterisk and no optional mark by default", async () => {
		await render(
			<FieldShell label="Turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.queryByText(/\*/)).not.toBeOnTheScreen();
		expect(screen.queryByText(/opcional/)).not.toBeOnTheScreen();
	});

	it("marks an optional field with a muted note", async () => {
		await render(
			<FieldShell label="Descrição" optional>
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.getByText("Descrição (opcional)")).toBeOnTheScreen();
		expect(screen.getByText(" (opcional)")).toHaveProp(
			"className",
			expect.stringContaining("text-text-muted"),
		);
	});

	it("shows no error message when there is no error", async () => {
		await render(
			<FieldShell label="Turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
	});

	it("shows the error below the control as a live alert in the error color", async () => {
		await render(
			<FieldShell label="Turma" error="Informe a turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		const error = screen.getByRole("alert", { name: "Informe a turma" });

		expect(error).toHaveProp("accessibilityLiveRegion", "polite");
		expect(classesOf(error.props.className)).toEqual(
			expect.arrayContaining(["text-caption", "text-error"]),
		);
	});

	it("announces the error on iOS, which has no live region", async () => {
		jest.replaceProperty(Platform, "OS", "ios");

		await render(
			<FieldShell label="Turma" error="Informe a turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(announcedMessages()).toEqual(["Informe a turma"]);
	});

	it("announces again when the error message changes", async () => {
		jest.replaceProperty(Platform, "OS", "ios");
		const { rerender } = await render(
			<FieldShell label="Turma" error="Informe a turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		await rerender(
			<FieldShell label="Turma" error="Turma não encontrada">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(announcedMessages()).toEqual([
			"Informe a turma",
			"Turma não encontrada",
		]);
	});

	it("leaves the announcement to the live region on Android", async () => {
		jest.replaceProperty(Platform, "OS", "android");

		await render(
			<FieldShell label="Turma" error="Informe a turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(announce).not.toHaveBeenCalled();
	});

	it("announces nothing when there is no error", async () => {
		jest.replaceProperty(Platform, "OS", "ios");

		await render(
			<FieldShell label="Turma">
				<Text>controle</Text>
			</FieldShell>,
		);

		expect(announce).not.toHaveBeenCalled();
	});
});
