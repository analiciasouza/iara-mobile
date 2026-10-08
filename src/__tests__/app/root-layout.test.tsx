import AsyncStorage from "@react-native-async-storage/async-storage";
import { persistQueryClientSave } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import {
	act,
	cleanup,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import * as SplashScreen from "expo-splash-screen";

import { queryKeys } from "@/api/query-keys";
import { AppFonts } from "@/constants/fonts";
import { queryClient, queryPersistOptions } from "@/lib/query-client";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));
jest.mock("expo-splash-screen", () => ({
	preventAutoHideAsync: jest.fn(),
	hide: jest.fn(),
}));

const APP_DIRECTORY = "./src/app";
const LESSON_PLANS = { count: 1, results: [{ id: "plan-1" }] };
// O persister grava no máximo uma vez por segundo: a espera precisa cobrir esse intervalo.
const PERSIST_WAIT_MS = 3000;

const mockedUseFonts = jest.mocked(useFonts);
const hideSplash = jest.mocked(SplashScreen.hide);
const readFromDevice = jest.mocked(AsyncStorage.getItem);
const writeToDevice = jest.mocked(AsyncStorage.setItem);

function textSavedOnDevice() {
	return writeToDevice.mock.calls.map(([, value]) => value).join("");
}

describe("root layout", () => {
	beforeEach(async () => {
		mockedUseFonts.mockReset();
		hideSplash.mockReset();
		readFromDevice.mockClear();
		writeToDevice.mockClear();
		queryClient.clear();
		await AsyncStorage.clear();
	});

	afterEach(async () => {
		// A tela sai antes de o cache ser limpo: com ela montada, a limpeza agendaria uma gravação que
		// ficaria presa quando o próximo `renderRouter` reinicia o relógio falso.
		await cleanup();
		queryClient.clear();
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

	it("restores the query cache saved on the device when the app opens", async () => {
		mockedUseFonts.mockReturnValue([true, null]);
		queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
		await persistQueryClientSave({ queryClient, ...queryPersistOptions });
		queryClient.clear();

		await renderRouter(APP_DIRECTORY);

		await waitFor(() =>
			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toEqual(
				LESSON_PLANS,
			),
		);
	});

	it("saves on the device the data that arrives while the app is open", async () => {
		mockedUseFonts.mockReturnValue([true, null]);
		await renderRouter(APP_DIRECTORY);
		// A gravação só começa depois de o cache do aparelho ter sido lido.
		await waitFor(() => expect(readFromDevice).toHaveBeenCalled());

		await act(async () => {
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);
		});

		await waitFor(() => expect(textSavedOnDevice()).toContain("plan-1"), {
			timeout: PERSIST_WAIT_MS,
		});
	});
});
