import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";
import { OptionListModal, type SelectOption } from "./option-list-modal";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const LABEL = "Plano de aula";
const EMPTY_MESSAGE = "Você ainda não tem planos de aula.";

const PLANS: SelectOption<string>[] = [
	{ label: "Geopolítica da Guerra Fria", value: "cold-war" },
	{ label: "Revolução Industrial", value: "industry" },
	{ label: "Brasil Colônia", value: "colony" },
];

type HostElement = ReturnType<typeof screen.getByRole>;
type ListProps = Partial<Parameters<typeof OptionListModal<string>>[0]>;

function renderList(props: ListProps = {}) {
	const element: ReactElement = (
		<OptionListModal
			visible
			label={LABEL}
			options={PLANS}
			value={null}
			onSelect={jest.fn()}
			onRequestClose={jest.fn()}
			{...props}
		/>
	);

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

// A lista é um contêiner, e não um controle: é achada pelo nome, e não pelo papel.
function optionGroup() {
	return screen.getByLabelText(LABEL);
}

function optionLabels() {
	return screen
		.queryAllByRole("radio")
		.map((option) => option.props.accessibilityLabel);
}

describe("OptionListModal", () => {
	it("shows nothing while not visible", async () => {
		await renderList({ visible: false });

		expect(optionLabels()).toEqual([]);
	});

	it("lists every option, in the given order, in a group named by the label", async () => {
		await renderList();

		expect(optionLabels()).toEqual([
			"Geopolítica da Guerra Fria",
			"Revolução Industrial",
			"Brasil Colônia",
		]);
		expect(optionGroup()).toHaveProp("accessibilityRole", "radiogroup");
	});

	it("has no visible title unless one is given", async () => {
		await renderList();

		expect(screen.queryByRole("header")).toBeNull();
	});

	it("shows the given title as a header above the options", async () => {
		await renderList({ title: "Trocar Plano" });

		expect(
			screen.getByRole("header", { name: "Trocar Plano" }),
		).toBeOnTheScreen();
	});

	it("marks nothing while no value is chosen", async () => {
		await renderList();

		expect(screen.queryAllByRole("radio", { checked: true })).toHaveLength(0);
	});

	it("marks only the chosen option, with an icon and not only by state", async () => {
		await renderList({ value: "industry" });

		const chosen = screen.getByRole("radio", { checked: true });

		expect(chosen).toHaveProp("accessibilityLabel", "Revolução Industrial");
		expect(chosen.children).toHaveLength(2);
		expect(
			screen.getByRole("radio", { name: "Brasil Colônia" }).children,
		).toHaveLength(1);
	});

	it("reports the value of the pressed option and leaves the closing to the owner", async () => {
		const onSelect = jest.fn();
		const onRequestClose = jest.fn();
		await renderList({ onSelect, onRequestClose });

		await fireEvent.press(
			screen.getByRole("radio", { name: "Brasil Colônia" }),
		);

		expect(onSelect).toHaveBeenCalledTimes(1);
		expect(onSelect).toHaveBeenCalledWith("colony");
		expect(onRequestClose).not.toHaveBeenCalled();
	});

	it("asks to close, without choosing, when the area outside the card is pressed", async () => {
		const onSelect = jest.fn();
		const onRequestClose = jest.fn();
		await renderList({ onSelect, onRequestClose });

		await fireEvent.press(
			screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
		expect(onSelect).not.toHaveBeenCalled();
	});

	it("asks to close on the Android back button", async () => {
		const onRequestClose = jest.fn();
		await renderList({ onRequestClose });

		await fireEvent(
			modalAround(screen.getAllByRole("radio")[0]),
			"requestClose",
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("says the given message when there is no option", async () => {
		await renderList({ options: [], emptyMessage: EMPTY_MESSAGE });

		expect(screen.getByText(EMPTY_MESSAGE)).toBeOnTheScreen();
		expect(optionLabels()).toEqual([]);
	});

	it("does not show the empty message while there are options", async () => {
		await renderList({ emptyMessage: EMPTY_MESSAGE });

		expect(screen.queryByText(EMPTY_MESSAGE)).toBeNull();
	});

	it("stays blank when there is no option and no message", async () => {
		await renderList({ options: [] });

		expect(optionLabels()).toEqual([]);
		expect(optionGroup()).toHaveProp("accessibilityRole", "radiogroup");
	});

	it("accepts numeric values", async () => {
		const onSelect = jest.fn();
		await render(
			<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
				<OptionListModal
					visible
					label="Duração"
					options={[
						{ label: "50 minutos", value: 50 },
						{ label: "100 minutos", value: 100 },
					]}
					value={50}
					onSelect={onSelect}
					onRequestClose={jest.fn()}
				/>
			</SafeAreaProvider>,
		);

		await fireEvent.press(screen.getByRole("radio", { name: "100 minutos" }));

		expect(onSelect).toHaveBeenCalledWith(100);
	});
});
