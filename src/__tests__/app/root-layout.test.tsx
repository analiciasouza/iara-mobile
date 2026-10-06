import { useFonts } from "expo-font";
import { renderRouter, screen } from "expo-router/testing-library";
import * as SplashScreen from "expo-splash-screen";

import { AppFonts } from "@/constants/fonts";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));
jest.mock("expo-splash-screen", () => ({
	preventAutoHideAsync: jest.fn(),
	hide: jest.fn(),
}));

const APP_DIRECTORY = "./src/app";

const mockedUseFonts = jest.mocked(useFonts);
const hideSplash = jest.mocked(SplashScreen.hide);

describe("root layout", () => {
	beforeEach(() => {
		mockedUseFonts.mockReset();
		hideSplash.mockReset();
	});

	it("asks for every font of the app", async () => {
		mockedUseFonts.mockReturnValue([true, null]);

		await renderRouter(APP_DIRECTORY);

		expect(mockedUseFonts).toHaveBeenCalledWith(AppFonts);
	});

	it("keeps the splash screen and renders no screen while the fonts load", async () => {
		mockedUseFonts.mockReturnValue([false, null]);

		await renderRouter(APP_DIRECTORY);

		expect(screen.queryByRole("header")).not.toBeOnTheScreen();
		expect(hideSplash).not.toHaveBeenCalled();
	});

	it("hides the splash screen and shows the app once the fonts are loaded", async () => {
		mockedUseFonts.mockReturnValue([true, null]);

		await renderRouter(APP_DIRECTORY);

		expect(screen.getByRole("header", { name: "Início" })).toBeOnTheScreen();
		expect(hideSplash).toHaveBeenCalledTimes(1);
	});

	it("opens the app with the system font when the fonts fail to load", async () => {
		mockedUseFonts.mockReturnValue([false, new Error("font download failed")]);

		await renderRouter(APP_DIRECTORY);

		expect(screen.getByRole("header", { name: "Início" })).toBeOnTheScreen();
		expect(hideSplash).toHaveBeenCalledTimes(1);
	});
});
