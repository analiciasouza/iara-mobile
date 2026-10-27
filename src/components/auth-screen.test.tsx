import { fireEvent, render, screen } from "@testing-library/react-native";
import { StatusBar } from "expo-status-bar";
import type { ReactElement } from "react";
import { type ImageSourcePropType, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Sizes } from "@/constants/theme";

import { AuthScreen } from "./auth-screen";

jest.mock("expo-status-bar", () => ({
	...jest.requireActual("expo-status-bar"),
	StatusBar: jest.fn(() => null),
}));

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const CONTENT = "Conteúdo da tela";
const LOGO_FILE: ImageSourcePropType = require("../../assets/images/iara-logo.png");

function renderOnDevice(element: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function content() {
	return <Text>{CONTENT}</Text>;
}

describe("AuthScreen", () => {
	const statusBar = jest.mocked(StatusBar);

	beforeEach(() => {
		statusBar.mockClear();
	});

	it("shows the content of the screen", async () => {
		await renderOnDevice(<AuthScreen>{content()}</AuthScreen>);

		expect(screen.getByText(CONTENT)).toBeOnTheScreen();
	});

	it("asks for the dark status bar, for the white background", async () => {
		await renderOnDevice(<AuthScreen>{content()}</AuthScreen>);

		const styles = statusBar.mock.calls.map(([props]) => props.style);
		expect(styles.length).toBeGreaterThan(0);
		expect(new Set(styles)).toEqual(new Set(["dark"]));
	});

	it("has no logo and no back action unless asked", async () => {
		await renderOnDevice(<AuthScreen>{content()}</AuthScreen>);

		expect(screen.queryByRole("image")).not.toBeOnTheScreen();
		expect(screen.queryByRole("button")).not.toBeOnTheScreen();
	});

	it("shows the IARA logo when asked", async () => {
		await renderOnDevice(<AuthScreen showLogo>{content()}</AuthScreen>);

		expect(screen.getByRole("image", { name: "IARA" })).toBeOnTheScreen();
	});

	it("draws the logo from the image file, centered and with the logo size tokens", async () => {
		await renderOnDevice(<AuthScreen showLogo>{content()}</AuthScreen>);

		const image = screen.getByRole("image", { name: "IARA" });
		expect(image.type).toBe("Image");
		expect(image.props.source).toBe(LOGO_FILE);
		expect(String(image.props.className).split(" ")).toEqual(
			expect.arrayContaining(["w-logo-width", "h-logo-height", "self-center"]),
		);
	});

	it("shows a single Voltar control, with the visible text, when the screen can go back", async () => {
		await renderOnDevice(
			<AuthScreen onBackPress={jest.fn()}>{content()}</AuthScreen>,
		);

		expect(screen.getAllByRole("button", { name: "Voltar" })).toHaveLength(1);
		expect(screen.getByText("Voltar")).toBeOnTheScreen();
	});

	it("calls the back action when Voltar is pressed", async () => {
		const onBackPress = jest.fn();
		await renderOnDevice(
			<AuthScreen onBackPress={onBackPress}>{content()}</AuthScreen>,
		);

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(onBackPress).toHaveBeenCalledTimes(1);
	});

	it("gives Voltar the minimum touch height", async () => {
		await renderOnDevice(
			<AuthScreen onBackPress={jest.fn()}>{content()}</AuthScreen>,
		);

		const backButton = screen.getByRole("button", { name: "Voltar" });
		expect(String(backButton.props.className).split(" ")).toContain(
			"min-h-touch",
		);
		expect(Sizes.touch).toBeGreaterThanOrEqual(44);
	});

	it("puts the logo above the back action and the content last", async () => {
		await renderOnDevice(
			<AuthScreen showLogo onBackPress={jest.fn()}>
				{content()}
			</AuthScreen>,
		);

		const column = screen.getByRole("image", { name: "IARA" }).parent;
		expect(column?.children).toEqual([
			screen.getByRole("image", { name: "IARA" }),
			screen.getByRole("button", { name: "Voltar" }),
			screen.getByText(CONTENT),
		]);
	});
});
