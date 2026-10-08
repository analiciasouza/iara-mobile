import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MODAL_CARD_BACKDROP_TEST_ID, ModalCard } from "./modal-card";

const TOP_INSET = 47;
const BOTTOM_INSET = 34;
const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: TOP_INSET, left: 0, right: 0, bottom: BOTTOM_INSET },
};
const MODAL_HOST = "Modal";

type HostElement = ReturnType<typeof screen.getByText>;

function renderOnDevice(element: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function ancestorsOf(element: HostElement) {
	const ancestors: HostElement[] = [];
	for (let node = element.parent; node; node = node.parent) {
		ancestors.push(node);
	}
	return ancestors;
}

function classesOf(element: HostElement | undefined) {
	return String(element?.props.className).split(" ");
}

function cardAround(element: HostElement) {
	return ancestorsOf(element).find(
		({ props }) => props.accessibilityViewIsModal === true,
	);
}

// A película é irmã do cartão modal, e por isso fica oculta para o leitor de tela: a busca
// precisa incluir os elementos ocultos.
function backdrop() {
	return screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
		includeHiddenElements: true,
	});
}

function modalAround(element: HostElement) {
	const modal = ancestorsOf(element).find(({ type }) => type === MODAL_HOST);
	if (!modal) {
		throw new Error("The element is not inside a modal");
	}
	return modal;
}

function scrimAround(element: HostElement) {
	return ancestorsOf(element).find(({ props }) =>
		String(props.className).split(" ").includes("bg-scrim"),
	);
}

describe("ModalCard", () => {
	it("shows its content when visible", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		expect(screen.getByText("Conteúdo do modal")).toBeOnTheScreen();
	});

	it("shows nothing when not visible", async () => {
		await renderOnDevice(
			<ModalCard visible={false} onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		expect(screen.queryByText("Conteúdo do modal")).not.toBeOnTheScreen();
	});

	it("draws the content on a form-surface card with the card radius", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		const card = cardAround(screen.getByText("Conteúdo do modal"));

		expect(classesOf(card)).toEqual(
			expect.arrayContaining(["bg-surface-form", "rounded-card"]),
		);
	});

	it("covers the screen behind the card with the scrim, on a transparent modal", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);
		const content = screen.getByText("Conteúdo do modal");

		expect(scrimAround(content)).toBeDefined();
		expect(modalAround(content)).toHaveProp("transparent", true);
	});

	it("keeps the card clear of the safe areas of the device", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		const scrim = scrimAround(screen.getByText("Conteúdo do modal"));

		expect(StyleSheet.flatten(scrim?.props.style)).toMatchObject({
			paddingTop: TOP_INSET,
			paddingBottom: BOTTOM_INSET,
		});
	});

	it("traps the screen reader focus inside the card", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		expect(cardAround(screen.getByText("Conteúdo do modal"))).toBeDefined();
	});

	it("asks to close on the Android back button", async () => {
		const onRequestClose = jest.fn();
		await renderOnDevice(
			<ModalCard visible onRequestClose={onRequestClose}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);
		await fireEvent(
			modalAround(screen.getByText("Conteúdo do modal")),
			"requestClose",
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("asks to close on the screen reader escape gesture", async () => {
		const onRequestClose = jest.fn();
		await renderOnDevice(
			<ModalCard visible onRequestClose={onRequestClose}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		await fireEvent(
			screen.getByText("Conteúdo do modal"),
			"accessibilityEscape",
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("has no pressable backdrop unless a backdrop action is given", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		expect(
			screen.queryByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		).not.toBeOnTheScreen();
	});

	it("calls the backdrop action when the area outside the card is pressed", async () => {
		const onBackdropPress = jest.fn();
		const onRequestClose = jest.fn();
		await renderOnDevice(
			<ModalCard
				visible
				onRequestClose={onRequestClose}
				onBackdropPress={onBackdropPress}
			>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		await fireEvent.press(backdrop());

		expect(onBackdropPress).toHaveBeenCalledTimes(1);
		expect(onRequestClose).not.toHaveBeenCalled();
	});

	it("keeps the backdrop out of the accessibility tree", async () => {
		await renderOnDevice(
			<ModalCard visible onRequestClose={jest.fn()} onBackdropPress={jest.fn()}>
				<Text>Conteúdo do modal</Text>
			</ModalCard>,
		);

		expect(backdrop()).toHaveProp("accessible", false);
		expect(backdrop()).toHaveProp("importantForAccessibility", "no");
		expect(
			screen.queryByTestId(MODAL_CARD_BACKDROP_TEST_ID),
		).not.toBeOnTheScreen();
	});
});
