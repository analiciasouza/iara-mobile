import { fireEvent, render, screen } from "@testing-library/react-native";
import Eye from "lucide-react-native/icons/eye";
import Trash from "lucide-react-native/icons/trash";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ActionMenu } from "./action-menu";
import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const TITLE = "Geopolítica da Guerra Fria";

type HostElement = ReturnType<typeof screen.getByRole>;
type MenuProps = Partial<Parameters<typeof ActionMenu>[0]>;

function renderMenu(props: MenuProps = {}) {
	const onView = jest.fn();
	const onDelete = jest.fn();
	const rendered = render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<ActionMenu
				visible
				title={TITLE}
				items={[
					{ label: "Ver plano", icon: Eye, onPress: onView },
					{ label: "Excluir", icon: Trash, onPress: onDelete },
				]}
				onRequestClose={jest.fn()}
				{...props}
			/>
		</SafeAreaProvider>,
	);
	return { onView, onDelete, rendered };
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

function itemLabels() {
	return screen
		.getAllByRole("menuitem")
		.map((item) => item.props.accessibilityLabel);
}

describe("ActionMenu", () => {
	it("says which item the actions belong to", async () => {
		await renderMenu().rendered;

		expect(screen.getByRole("header", { name: TITLE })).toBeOnTheScreen();
	});

	it("lists the actions in the given order, each with its text", async () => {
		await renderMenu().rendered;

		expect(itemLabels()).toEqual(["Ver plano", "Excluir"]);
		expect(screen.getByText("Ver plano")).toBeOnTheScreen();
		expect(screen.getByText("Excluir")).toBeOnTheScreen();
	});

	it("gives every action a touch area of at least 44pt", async () => {
		await renderMenu().rendered;

		for (const item of screen.getAllByRole("menuitem")) {
			expect(String(item.props.className).split(" ")).toContain("min-h-touch");
		}
	});

	it("calls only the pressed action", async () => {
		const { onView, onDelete, rendered } = renderMenu();
		await rendered;

		await fireEvent.press(screen.getByRole("menuitem", { name: "Excluir" }));

		expect(onDelete).toHaveBeenCalledTimes(1);
		expect(onView).not.toHaveBeenCalled();
	});

	it("keeps a disabled action in the menu without running it", async () => {
		const onView = jest.fn();
		const onDelete = jest.fn();
		await render(
			<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
				<ActionMenu
					visible
					title={TITLE}
					items={[
						{ label: "Ver plano", icon: Eye, onPress: onView },
						{
							label: "Excluir",
							icon: Trash,
							onPress: onDelete,
							disabled: true,
						},
					]}
					onRequestClose={jest.fn()}
				/>
			</SafeAreaProvider>,
		);
		const deleteItem = screen.getByRole("menuitem", { name: "Excluir" });

		await fireEvent.press(deleteItem);

		expect(deleteItem).toBeDisabled();
		expect(onDelete).not.toHaveBeenCalled();
		expect(screen.getByRole("menuitem", { name: "Ver plano" })).toBeEnabled();
	});

	it("shows nothing when not visible", async () => {
		await renderMenu({ visible: false }).rendered;

		expect(screen.queryByRole("menuitem")).not.toBeOnTheScreen();
	});

	it("asks to close on a press outside the card", async () => {
		const onRequestClose = jest.fn();
		await renderMenu({ onRequestClose }).rendered;

		await fireEvent.press(
			screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("asks to close on the Android back button", async () => {
		const onRequestClose = jest.fn();
		await renderMenu({ onRequestClose }).rendered;

		await fireEvent(
			modalAround(screen.getByRole("header", { name: TITLE })),
			"requestClose",
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});
});
