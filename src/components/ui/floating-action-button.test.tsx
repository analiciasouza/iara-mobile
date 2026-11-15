import { fireEvent, render, screen } from "@testing-library/react-native";
import { BottomTabBarHeightContext } from "expo-router/tabs";
import Plus from "lucide-react-native/icons/plus";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Sizes, Spacing } from "@/constants/theme";

import {
	FloatingActionButton,
	FloatingActionButtonSpacer,
} from "./floating-action-button";

const LABEL = "Cadastrar";
const BOTTOM_INSET = 34;
const RIGHT_INSET = 12;
const TAB_BAR_HEIGHT = 64;
const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: RIGHT_INSET, bottom: BOTTOM_INSET },
};

type ButtonProps = Partial<Parameters<typeof FloatingActionButton>[0]>;

function renderButton(
	props: ButtonProps = {},
	wrap: (button: ReactNode) => ReactNode = (button) => button,
) {
	const onPress = jest.fn();
	const rendered = render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{wrap(
				<FloatingActionButton
					icon={Plus}
					accessibilityLabel={LABEL}
					onPress={onPress}
					{...props}
				/>,
			)}
		</SafeAreaProvider>,
	);
	return { onPress, rendered };
}

function insideTabs(button: ReactNode) {
	return (
		<BottomTabBarHeightContext.Provider value={TAB_BAR_HEIGHT}>
			{button}
		</BottomTabBarHeightContext.Provider>
	);
}

function button() {
	return screen.getByRole("button", { name: LABEL });
}

function positionOf(element: ReturnType<typeof button>) {
	const { bottom, right } = StyleSheet.flatten(element.props.style);
	return { bottom, right };
}

describe("FloatingActionButton", () => {
	it("is a button announced by the given label", async () => {
		await renderButton().rendered;

		expect(button()).toBeOnTheScreen();
	});

	it("calls the action when pressed", async () => {
		const { onPress, rendered } = renderButton();
		await rendered;

		await fireEvent.press(button());

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("draws the icon in the color over primary, at the icon size", async () => {
		await renderButton().rendered;

		const icon = button().children[0];
		expect(icon).toHaveProp("stroke", Colors["on-primary"]);
		expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});

	it("is a primary circle of the button size, floating over the screen", async () => {
		await renderButton().rendered;

		expect(String(button().props.className).split(" ")).toEqual(
			expect.arrayContaining([
				"absolute",
				"size-button",
				"rounded-full",
				"bg-primary",
			]),
		);
	});

	it("sits above the tab bar, which already keeps the bottom safe area", async () => {
		await renderButton({}, insideTabs).rendered;

		expect(positionOf(button())).toEqual({
			bottom: Spacing.four,
			right: Spacing.five + RIGHT_INSET,
		});
	});

	it("keeps clear of the bottom safe area outside the tabs", async () => {
		await renderButton().rendered;

		expect(positionOf(button())).toEqual({
			bottom: Spacing.four + BOTTOM_INSET,
			right: Spacing.five + RIGHT_INSET,
		});
	});

	it("tells whether the menu it opens is expanded", async () => {
		const { rendered } = renderButton({ expanded: false });
		await rendered;
		expect(button()).not.toBeExpanded();

		await (await rendered).rerender(
			<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
				<FloatingActionButton
					icon={Plus}
					accessibilityLabel={LABEL}
					onPress={jest.fn()}
					expanded
				/>
			</SafeAreaProvider>,
		);

		expect(button()).toBeExpanded();
	});

	it("is enabled unless told otherwise", async () => {
		await renderButton().rendered;

		expect(button()).toBeEnabled();
	});

	it("ignores presses while disabled, and says so", async () => {
		const { onPress, rendered } = renderButton({ disabled: true });
		await rendered;

		await fireEvent.press(button());

		expect(button()).toBeDisabled();
		expect(onPress).not.toHaveBeenCalled();
	});
});

describe("FloatingActionButtonSpacer", () => {
	it("takes the height of the button and stays out of the screen reader", async () => {
		await render(<FloatingActionButtonSpacer />);

		expect(screen.toJSON()).toMatchObject({
			props: {
				className: "h-button",
				importantForAccessibility: "no-hide-descendants",
				accessibilityElementsHidden: true,
			},
		});
	});
});
