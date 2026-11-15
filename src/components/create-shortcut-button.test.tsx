import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { CreateShortcutButton } from "./create-shortcut-button";
import { MODAL_CARD_BACKDROP_TEST_ID } from "./ui/modal-card";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

async function renderButton() {
	const onNewLesson = jest.fn();
	const onNewActivity = jest.fn();
	await render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<CreateShortcutButton
				onNewLesson={onNewLesson}
				onNewActivity={onNewActivity}
			/>
		</SafeAreaProvider>,
	);
	return { onNewLesson, onNewActivity };
}

function createButton() {
	return screen.getByRole("button", { name: "Cadastrar" });
}

function menuItem(name: string) {
	return screen.getByRole("menuitem", { name });
}

type HostElement = ReturnType<typeof screen.getByRole>;

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === "Modal") {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

async function openMenu() {
	await fireEvent.press(createButton());
}

describe("CreateShortcutButton", () => {
	afterEach(async () => {
		await act(async () => onlineManager.setOnline(true));
	});

	it("is a button named Cadastrar, with its menu closed", async () => {
		await renderButton();

		expect(createButton()).toBeOnTheScreen();
		expect(createButton()).not.toBeExpanded();
		expect(screen.queryByRole("menuitem")).toBeNull();
	});

	it("opens the menu with Nova aula and Nova atividade, and says it is expanded", async () => {
		await renderButton();

		await openMenu();

		expect(screen.getByRole("header", { name: "Cadastrar" })).toBeOnTheScreen();
		expect(
			screen
				.getAllByRole("menuitem")
				.map((item) => item.props.accessibilityLabel),
		).toEqual(["Nova aula", "Nova atividade"]);
		expect(createButton()).toBeExpanded();
	});

	it("closes the menu and opens the new lesson form", async () => {
		const { onNewLesson, onNewActivity } = await renderButton();
		await openMenu();

		await fireEvent.press(menuItem("Nova aula"));

		expect(onNewLesson).toHaveBeenCalledTimes(1);
		expect(onNewActivity).not.toHaveBeenCalled();
		expect(screen.queryByRole("menuitem")).toBeNull();
		expect(createButton()).not.toBeExpanded();
	});

	it("closes the menu and opens the new activity form", async () => {
		const { onNewLesson, onNewActivity } = await renderButton();
		await openMenu();

		await fireEvent.press(menuItem("Nova atividade"));

		expect(onNewActivity).toHaveBeenCalledTimes(1);
		expect(onNewLesson).not.toHaveBeenCalled();
		expect(screen.queryByRole("menuitem")).toBeNull();
	});

	it("closes the menu without choosing when touching outside it", async () => {
		const { onNewLesson, onNewActivity } = await renderButton();
		await openMenu();

		await fireEvent.press(
			screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		);

		expect(screen.queryByRole("menuitem")).toBeNull();
		expect(createButton()).not.toBeExpanded();
		expect(onNewLesson).not.toHaveBeenCalled();
		expect(onNewActivity).not.toHaveBeenCalled();
	});

	it("closes the menu without choosing on the back button", async () => {
		await renderButton();
		await openMenu();

		await fireEvent(
			modalAround(screen.getByRole("header", { name: "Cadastrar" })),
			"requestClose",
		);

		expect(screen.queryByRole("menuitem")).toBeNull();
		expect(createButton()).not.toBeExpanded();
	});

	it("is disabled without connection", async () => {
		onlineManager.setOnline(false);
		await renderButton();

		await fireEvent.press(createButton());

		expect(createButton()).toBeDisabled();
		expect(screen.queryByRole("menuitem")).toBeNull();
	});

	it("disables both options when the connection drops with the menu open", async () => {
		const { onNewLesson } = await renderButton();
		await openMenu();

		await act(async () => onlineManager.setOnline(false));
		await fireEvent.press(menuItem("Nova aula"));

		expect(menuItem("Nova aula")).toBeDisabled();
		expect(menuItem("Nova atividade")).toBeDisabled();
		expect(onNewLesson).not.toHaveBeenCalled();
	});
});
