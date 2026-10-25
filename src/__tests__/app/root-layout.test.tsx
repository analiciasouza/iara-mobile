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
import * as SecureStore from "expo-secure-store";
import * as SplashScreen from "expo-splash-screen";
import { AccessibilityInfo } from "react-native";
import { apiRequest } from "@/api/client";
import { queryKeys } from "@/api/query-keys";
import {
	clearTokenPair,
	readTokenPair,
	saveTokenPair,
} from "@/auth/token-storage";
import { AppFonts } from "@/constants/fonts";
import { queryClient, queryPersistOptions } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	installFakeApi,
} from "@/test-support/fake-api";

jest.mock("expo-font", () => ({ useFonts: jest.fn() }));
jest.mock("expo-splash-screen", () => ({
	preventAutoHideAsync: jest.fn(),
	hide: jest.fn(),
}));

const APP_DIRECTORY = "./src/app";
// O Início não tem título de tela: quem o identifica é a saudação, com ou sem o nome.
const HOME_GREETING = /^Olá/;
// O splash animado inteiro é lido como a imagem da marca.
const ANIMATED_SPLASH = { name: "IARA" };
const LESSON_PLANS = { count: 1, results: [{ id: "plan-1" }] };
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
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
		// A maioria dos testes abre o app com a sessão já gravada no aparelho.
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		// A tela sai antes de o cache ser limpo: com ela montada, a limpeza agendaria uma gravação que
		// ficaria presa quando o próximo `renderRouter` reinicia o relógio falso.
		await cleanup();
		// O Início busca dados ao abrir, e o persister agenda a gravação no relógio falso do
		// `renderRouter`. Se ela não terminar aqui, o próximo `renderRouter` troca o relógio, a
		// gravação nunca acontece, e o persister, que só grava uma vez por vez, para de gravar.
		await act(() => jest.advanceTimersByTimeAsync(PERSIST_WAIT_MS));
		queryClient.clear();
		await clearTokenPair();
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

		expect(
			await screen.findByRole("header", { name: HOME_GREETING }),
		).toBeOnTheScreen();
		expect(hideSplash).toHaveBeenCalledTimes(1);
	});

	it("opens the app with the system font when the fonts fail to load", async () => {
		mockedUseFonts.mockReturnValue([false, new Error("font download failed")]);

		await renderRouter(APP_DIRECTORY);

		expect(
			await screen.findByRole("header", { name: HOME_GREETING }),
		).toBeOnTheScreen();
		expect(hideSplash).toHaveBeenCalledTimes(1);
	});

	describe("animated splash", () => {
		// O splash só começa a animação depois de ler o ajuste "reduzir movimento": segurar essa
		// resposta deixa o splash na tela pelo tempo que o teste quiser.
		function holdReduceMotionSetting() {
			const setting = deferred<boolean>();
			jest
				.mocked(AccessibilityInfo.isReduceMotionEnabled)
				.mockReturnValueOnce(setting.promise);
			return setting;
		}

		it("does not start before the app is ready", async () => {
			mockedUseFonts.mockReturnValue([false, null]);

			await renderRouter(APP_DIRECTORY);

			expect(
				screen.queryByRole("image", ANIMATED_SPLASH),
			).not.toBeOnTheScreen();
		});

		it("takes the place of the native splash and hides the app until the animation ends", async () => {
			mockedUseFonts.mockReturnValue([true, null]);
			const setting = holdReduceMotionSetting();

			await renderRouter(APP_DIRECTORY);

			expect(
				await screen.findByRole("image", ANIMATED_SPLASH),
			).toBeOnTheScreen();
			expect(hideSplash).toHaveBeenCalledTimes(1);
			// O app já monta por baixo, para estar pronto quando a camada sumir, mas o splash prende o
			// leitor de tela e o tira da árvore de acessibilidade.
			expect(screen.queryByRole("header")).not.toBeOnTheScreen();

			await act(async () => setting.resolve(false));

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(
				screen.queryByRole("image", ANIMATED_SPLASH),
			).not.toBeOnTheScreen();
		});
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
	describe("auth gate", () => {
		// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que
		// é uma promise, entregaria o resultado dela, sem `getSegments`.
		async function openApp(initialUrl?: string) {
			const router = renderRouter(APP_DIRECTORY, { initialUrl });
			await router;
			await screen.findAllByRole("header");
			return { router };
		}

		beforeEach(() => {
			mockedUseFonts.mockReturnValue([true, null]);
		});

		it("opens the app when the device has a session", async () => {
			const { router } = await openApp();

			expect(
				screen.getByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(app)", "(home)"]);
		});

		it("opens the login when the device has no session", async () => {
			await clearTokenPair();

			const { router } = await openApp();

			expect(
				screen.getByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
			expect(screen.queryAllByRole("tab")).toHaveLength(0);
		});

		it("sends to the login whoever tries to open a screen of the app without a session", async () => {
			await clearTokenPair();

			const { router } = await openApp("/profile");

			expect(
				screen.getByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
		});

		it("sends to the app whoever tries to open the login with a session", async () => {
			const { router } = await openApp("/login");

			expect(
				screen.getByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(app)", "(home)"]);
		});

		it("keeps the splash screen and shows neither the login nor the app while the session is being read", async () => {
			const storedAccess = deferred<string | null>();
			jest
				.mocked(SecureStore.getItemAsync)
				.mockReturnValueOnce(storedAccess.promise);

			await renderRouter(APP_DIRECTORY);

			expect(screen.queryByRole("header")).not.toBeOnTheScreen();
			expect(hideSplash).not.toHaveBeenCalled();

			await act(async () => storedAccess.resolve(TOKEN_PAIR.access));

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: "Bem-Vindo" })).toBeNull();
			expect(hideSplash).toHaveBeenCalledTimes(1);
		});

		it("keeps the splash screen while the fonts load, even with the session already read", async () => {
			mockedUseFonts.mockReturnValue([false, null]);

			await renderRouter(APP_DIRECTORY);
			await act(async () => {
				await readTokenPair();
			});

			expect(screen.queryByRole("header")).not.toBeOnTheScreen();
			expect(hideSplash).not.toHaveBeenCalled();
		});

		it("goes to the login when the backend refuses to renew the session", async () => {
			const api = installFakeApi();
			api.on("GET", "/lesson-plans/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Token expirado."),
			);
			api.on("POST", "/auth/token/refresh/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Refresh inválido."),
			);
			const { router } = await openApp();

			await act(async () => {
				await apiRequest("get", "/lesson-plans/").catch(() => undefined);
			});

			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
			await expect(readTokenPair()).resolves.toBeNull();
		});
	});
});
