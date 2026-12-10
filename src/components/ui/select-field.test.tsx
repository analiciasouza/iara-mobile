import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";
import { SelectField, type SelectOption } from "./select-field";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const LABEL = "Plano de aula";

const PLANS: SelectOption<number>[] = [
	{ label: "Geopolítica da Guerra Fria", value: 11 },
	{ label: "Revolução Industrial", value: 12 },
	{ label: "Brasil Colônia", value: 13 },
];

type HostElement = ReturnType<typeof screen.getByRole>;

function renderOnDevice(element: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

function optionLabels() {
	return screen
		.getAllByRole("radio")
		.map((option) => option.props.accessibilityLabel);
}

function ControlledSelect({ onChange }: { onChange: (value: number) => void }) {
	const [planId, setPlanId] = useState<number | null>(null);

	return (
		<SelectField
			label={LABEL}
			options={PLANS}
			value={planId}
			onChange={(value) => {
				setPlanId(value);
				onChange(value);
			}}
		/>
	);
}

describe("SelectField", () => {
	it("is a collapsed combobox named by its label", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		const field = screen.getByRole("combobox", { name: LABEL });

		expect(field).toBeCollapsed();
		expect(field).toBeEnabled();
		expect(screen.getByText(LABEL)).toBeOnTheScreen();
	});

	it("shows the placeholder of the design while nothing is selected", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.getByText("Selecionar")).toHaveProp(
			"className",
			expect.stringContaining("text-text-muted"),
		);
		expect(screen.getByRole("combobox")).toHaveAccessibilityValue({
			text: "Selecionar",
		});
	});

	it("shows the given placeholder instead of the default one", async () => {
		await renderOnDevice(
			<SelectField
				label="Vincular a uma aula"
				placeholder="Selecione uma aula"
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.getByText("Selecione uma aula")).toBeOnTheScreen();
		expect(screen.queryByText("Selecionar")).not.toBeOnTheScreen();
	});

	it("shows the label of the selected option as text and as accessible value", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={12}
				onChange={jest.fn()}
			/>,
		);

		const valueClasses = String(
			screen.getByText("Revolução Industrial").props.className,
		).split(" ");

		expect(valueClasses).toContain("text-text");
		expect(valueClasses).not.toContain("text-text-muted");
		expect(screen.getByRole("combobox")).toHaveAccessibilityValue({
			text: "Revolução Industrial",
		});
		expect(screen.queryByText("Selecionar")).not.toBeOnTheScreen();
	});

	it("falls back to the placeholder when the value matches no option", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={99}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.getByText("Selecionar")).toBeOnTheScreen();
	});

	it("keeps the list closed until the field is pressed", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(screen.queryAllByRole("radio")).toHaveLength(0);
	});

	it("opens the list with every option, in the given order, when pressed", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		await fireEvent.press(screen.getByRole("combobox"));

		expect(optionLabels()).toEqual([
			"Geopolítica da Guerra Fria",
			"Revolução Industrial",
			"Brasil Colônia",
		]);
		// Com a lista aberta, o campo fica atrás do modal, oculto para o leitor de tela.
		expect(
			screen.getByRole("combobox", { includeHiddenElements: true }),
		).toBeExpanded();
	});

	it("marks only the selected option as checked in the open list", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={12}
				onChange={jest.fn()}
			/>,
		);

		await fireEvent.press(screen.getByRole("combobox"));

		const checkedOptions = screen.getAllByRole("radio", { checked: true });

		expect(checkedOptions).toHaveLength(1);
		expect(checkedOptions[0]).toHaveProp(
			"accessibilityLabel",
			"Revolução Industrial",
		);
		expect(screen.getAllByRole("radio", { checked: false })).toHaveLength(2);
	});

	it("marks the selected option with an icon, not only by state", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={12}
				onChange={jest.fn()}
			/>,
		);

		await fireEvent.press(screen.getByRole("combobox"));

		const selected = screen.getByRole("radio", {
			name: "Revolução Industrial",
		});
		const other = screen.getByRole("radio", { name: "Brasil Colônia" });

		expect(selected.children).toHaveLength(2);
		expect(other.children).toHaveLength(1);
	});

	it("reports the chosen value and closes the list", async () => {
		const onChange = jest.fn();
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={onChange}
			/>,
		);
		await fireEvent.press(screen.getByRole("combobox"));

		await fireEvent.press(
			screen.getByRole("radio", { name: "Brasil Colônia" }),
		);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(13);
		expect(screen.queryAllByRole("radio")).toHaveLength(0);
		expect(screen.getByRole("combobox")).toBeCollapsed();
	});

	it("shows the chosen option in the field when the owner stores it", async () => {
		const onChange = jest.fn();
		await renderOnDevice(<ControlledSelect onChange={onChange} />);
		await fireEvent.press(screen.getByRole("combobox"));

		await fireEvent.press(
			screen.getByRole("radio", { name: "Geopolítica da Guerra Fria" }),
		);

		expect(screen.getByRole("combobox")).toHaveAccessibilityValue({
			text: "Geopolítica da Guerra Fria",
		});
		expect(onChange).toHaveBeenCalledWith(11);
	});

	it("closes without choosing when the area outside the list is pressed", async () => {
		const onChange = jest.fn();
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={onChange}
			/>,
		);
		await fireEvent.press(screen.getByRole("combobox"));

		await fireEvent.press(
			screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		);

		expect(screen.queryAllByRole("radio")).toHaveLength(0);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("closes without choosing on the Android back button", async () => {
		const onChange = jest.fn();
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={onChange}
			/>,
		);
		await fireEvent.press(screen.getByRole("combobox"));

		await fireEvent(
			modalAround(screen.getAllByRole("radio")[0]),
			"requestClose",
		);

		expect(screen.queryAllByRole("radio")).toHaveLength(0);
		expect(onChange).not.toHaveBeenCalled();
	});

	it("does not open when disabled, and exposes the disabled state", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={null}
				onChange={jest.fn()}
				disabled
			/>,
		);
		const field = screen.getByRole("combobox", { disabled: true });

		await fireEvent.press(field);

		expect(field).toBeDisabled();
		expect(screen.queryAllByRole("radio")).toHaveLength(0);
	});

	it("shows the helper text and reads it with the field", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={PLANS}
				value={12}
				onChange={jest.fn()}
				disabled
				helperText="Lembrete desativado"
			/>,
		);

		expect(screen.getByText("Lembrete desativado")).toBeOnTheScreen();
		expect(screen.getByRole("combobox", { name: LABEL })).toHaveProp(
			"accessibilityHint",
			"Lembrete desativado",
		);
		expect(screen.getByRole("combobox")).toHaveAccessibilityValue({
			text: "Revolução Industrial",
		});
	});

	it("announces that it is required and shows the asterisk", async () => {
		await renderOnDevice(
			<SelectField
				label="Turma"
				required
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("combobox", { name: "Turma, obrigatório" }),
		).toBeOnTheScreen();
		expect(screen.getByText("Turma *")).toBeOnTheScreen();
	});

	it("shows the optional mark and announces it", async () => {
		await renderOnDevice(
			<SelectField
				label="Vincular a uma aula"
				optional
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("combobox", { name: "Vincular a uma aula, opcional" }),
		).toBeOnTheScreen();
		expect(
			screen.getByText("Vincular a uma aula (opcional)"),
		).toBeOnTheScreen();
	});

	it("shows the error below the field and reads it with the field", async () => {
		await renderOnDevice(
			<SelectField
				label="Turma"
				error="Selecione a turma"
				options={PLANS}
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("alert", { name: "Selecione a turma" }),
		).toBeOnTheScreen();
		expect(screen.getByRole("combobox")).toHaveProp(
			"accessibilityHint",
			"Selecione a turma",
		);
	});

	it("accepts text values as well as numeric ones", async () => {
		const onChange = jest.fn();
		await renderOnDevice(
			<SelectField
				label="Tipo"
				options={[
					{ label: "Com aula", value: "LESSON" },
					{ label: "Avulsa", value: "STANDALONE" },
				]}
				value="LESSON"
				onChange={onChange}
			/>,
		);
		await fireEvent.press(screen.getByRole("combobox"));

		await fireEvent.press(screen.getByRole("radio", { name: "Avulsa" }));

		expect(onChange).toHaveBeenCalledWith("STANDALONE");
	});

	it("says the given message in the open list when there is no option", async () => {
		await renderOnDevice(
			<SelectField
				label={LABEL}
				options={[]}
				value={null}
				onChange={jest.fn()}
				emptyMessage="Você ainda não tem planos de aula."
			/>,
		);

		await fireEvent.press(screen.getByRole("combobox"));

		expect(
			screen.getByText("Você ainda não tem planos de aula."),
		).toBeOnTheScreen();
		expect(screen.queryAllByRole("radio")).toHaveLength(0);
	});
});
