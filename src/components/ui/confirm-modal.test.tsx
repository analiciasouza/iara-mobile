import { fireEvent, render, screen } from "@testing-library/react-native";
import Bell from "lucide-react-native/icons/bell";
import Trash from "lucide-react-native/icons/trash";
import type { ReactElement } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Sizes } from "@/constants/theme";

import { ConfirmModal } from "./confirm-modal";
import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const SVG_HOST = "RNSVGSvgView";
const TITLE = "Excluir esta atividade?";
const MESSAGE = "Essa ação não pode ser desfeita.";

type HostElement = ReturnType<typeof screen.getByRole>;
type ModalProps = Partial<Parameters<typeof ConfirmModal>[0]>;

function renderModal(props: ModalProps = {}) {
	const element: ReactElement = (
		<ConfirmModal
			visible
			title={TITLE}
			primaryAction={{ label: "Excluir", onPress: jest.fn() }}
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

function ancestorsOf(element: HostElement) {
	const ancestors: HostElement[] = [];
	for (let node = element.parent; node; node = node.parent) {
		ancestors.push(node);
	}
	return ancestors;
}

function descendantsOf(element: HostElement): HostElement[] {
	return element.children.flatMap((child) =>
		typeof child === "string" ? [] : [child, ...descendantsOf(child)],
	);
}

function classesOf(element: HostElement | undefined) {
	return String(element?.props.className).split(" ");
}

function cardAround(element: HostElement) {
	return ancestorsOf(element).find(
		({ props }) => props.accessibilityViewIsModal === true,
	);
}

function modalAround(element: HostElement) {
	const modal = ancestorsOf(element).find(({ type }) => type === MODAL_HOST);
	if (!modal) {
		throw new Error("The element is not inside a modal");
	}
	return modal;
}

function icons() {
	const title = screen.getByRole("header");
	const card = cardAround(title);
	return card
		? descendantsOf(card).filter(({ type }) => type === SVG_HOST)
		: [];
}

function buttonLabels() {
	return screen
		.getAllByRole("button")
		.map((button) => button.props.accessibilityLabel);
}

describe("ConfirmModal", () => {
	it("shows the title as a centered heading", async () => {
		await renderModal();

		const title = screen.getByRole("header", { name: TITLE });

		expect(classesOf(title)).toEqual(
			expect.arrayContaining(["text-title", "text-center"]),
		);
	});

	it("shows the short message below the title", async () => {
		await renderModal({ message: MESSAGE });

		expect(classesOf(screen.getByText(MESSAGE))).toContain("text-caption");
	});

	it("shows only the title when no message is given", async () => {
		await renderModal();

		expect(screen.queryByText(MESSAGE)).not.toBeOnTheScreen();
	});

	it("shows nothing when not visible", async () => {
		await renderModal({ visible: false });

		expect(screen.queryByRole("header", { name: TITLE })).not.toBeOnTheScreen();
		expect(screen.queryByRole("button")).not.toBeOnTheScreen();
	});

	it("draws a form-surface card with the card radius and traps the screen reader in it", async () => {
		await renderModal();

		const card = cardAround(screen.getByRole("header", { name: TITLE }));

		expect(classesOf(card)).toEqual(
			expect.arrayContaining(["bg-surface-form", "rounded-card"]),
		);
	});

	it("calls the primary action when its button is pressed", async () => {
		const onPress = jest.fn();
		await renderModal({ primaryAction: { label: "Entendi", onPress } });

		await fireEvent.press(screen.getByRole("button", { name: "Entendi" }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("uses the primary button for the main action by default", async () => {
		await renderModal({
			primaryAction: { label: "Entendi", onPress: jest.fn() },
		});

		expect(
			classesOf(screen.getByRole("button", { name: "Entendi" })),
		).toContain("bg-primary");
	});

	it("uses the destructive button for a destructive main action", async () => {
		await renderModal({
			primaryAction: {
				label: "Excluir",
				variant: "destructive",
				onPress: jest.fn(),
			},
		});

		const button = screen.getByRole("button", { name: "Excluir" });

		expect(classesOf(button)).toContain("bg-destructive");
		expect(classesOf(button)).not.toContain("bg-primary");
	});

	it("shows progress on the main action and ignores its press while loading", async () => {
		const onPress = jest.fn();
		await renderModal({
			primaryAction: { label: "Excluir", loading: true, onPress },
		});
		const button = screen.getByRole("button", { name: "Excluir", busy: true });

		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(onPress).not.toHaveBeenCalled();
	});

	it("keeps a disabled main action on the card, without running it", async () => {
		const onPress = jest.fn();
		await renderModal({
			primaryAction: { label: "Excluir", disabled: true, onPress },
		});
		const button = screen.getByRole("button", { name: "Excluir" });

		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(screen.getByText("Excluir")).toBeOnTheScreen();
		expect(onPress).not.toHaveBeenCalled();
	});

	it("has a single button when there is no secondary action", async () => {
		await renderModal();

		expect(buttonLabels()).toEqual(["Excluir"]);
	});

	it("shows the secondary action as a neutral button above the main one", async () => {
		await renderModal({
			secondaryAction: { label: "Cancelar", onPress: jest.fn() },
		});

		expect(buttonLabels()).toEqual(["Cancelar", "Excluir"]);
		expect(
			classesOf(screen.getByRole("button", { name: "Cancelar" })),
		).toContain("bg-neutral");
	});

	it("calls only the secondary action when its button is pressed", async () => {
		const onPrimaryPress = jest.fn();
		const onSecondaryPress = jest.fn();
		await renderModal({
			primaryAction: { label: "Excluir", onPress: onPrimaryPress },
			secondaryAction: { label: "Cancelar", onPress: onSecondaryPress },
		});

		await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

		expect(onSecondaryPress).toHaveBeenCalledTimes(1);
		expect(onPrimaryPress).not.toHaveBeenCalled();
	});

	it("asks to close on the Android back button", async () => {
		const onRequestClose = jest.fn();
		await renderModal({ onRequestClose });
		await fireEvent(
			modalAround(screen.getByRole("header", { name: TITLE })),
			"requestClose",
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("does not close by a press outside the card: the choice must be explicit", async () => {
		await renderModal();

		expect(
			screen.queryByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		).not.toBeOnTheScreen();
	});

	it("has no icon unless one is given", async () => {
		await renderModal();

		expect(icons()).toHaveLength(0);
	});

	it("draws the given icon at the top, in the dark primary color by default", async () => {
		await renderModal({ icon: Bell, title: "Lembrete ativado!" });

		const [icon] = icons();

		expect(icons()).toHaveLength(1);
		expect(icon).toHaveProp("stroke", Colors["primary-dark"]);
		expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});

	it("draws the icon in the color of the given token", async () => {
		await renderModal({ icon: Trash, iconColor: "neutral" });

		expect(icons()[0]).toHaveProp("stroke", Colors.neutral);
	});
});
