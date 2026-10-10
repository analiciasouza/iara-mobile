import AsyncStorage from "@react-native-async-storage/async-storage";
import { Slot } from "expo-router";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";
import { queryKeys } from "@/api/query-keys";
import ProfileScreen from "@/app/(app)/profile/index";
import { AuthProvider } from "@/auth/auth-context";
import {
	clearTokenPair,
	readTokenPair,
	saveTokenPair,
} from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const LESSON_PLANS = { count: 1, results: [{ id: "plan-1" }] };

// A tela lê a sessão do contexto: fora do app, quem o fornece é este layout.
function StandaloneLayout() {
	return (
		<AuthProvider>
			<Slot />
		</AuthProvider>
	);
}

function signOutButton() {
	return screen.getByRole("button", { name: "Sair" });
}

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é uma
// promise, entregaria o resultado dela, sem `getPathname`.
async function openProfile() {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: "/profile" });
	await router;
	await screen.findByRole("header", { name: "Componentes" });
	return { router };
}

describe("profile tab (provisional component showcase)", () => {
	let api: FakeApi;

	beforeEach(async () => {
		api = installFakeApi();
		api.on("POST", "/auth/logout/", () => ({ status: 204 }));
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	it("shows the component showcase", async () => {
		await openProfile();

		expect(
			screen.getByRole("header", { name: "Componentes" }),
		).toBeOnTheScreen();
		expect(screen.getByRole("header", { name: "Botões" })).toBeOnTheScreen();
	});

	it("goes back to the Início tab when the back arrow is pressed inside the tabs", async () => {
		const { router } = await openProfile();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/");
		expect(screen.getByRole("header", { name: "Início" })).toBeOnTheScreen();
	});

	it("stays where it is when the back arrow is pressed with nowhere to go back to", async () => {
		// Dentro das abas sempre há a aba inicial para onde voltar; sozinha, a tela não tem.
		const router = renderRouter({
			_layout: StandaloneLayout,
			index: ProfileScreen,
		});
		await router;

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/");
		expect(
			screen.getByRole("header", { name: "Componentes" }),
		).toBeOnTheScreen();
	});

	describe("provisional sign out", () => {
		it("goes to the login and removes the session from the device", async () => {
			const { router } = await openProfile();
			queryClient.setQueryData(queryKeys.lessonPlans, LESSON_PLANS);

			await fireEvent.press(signOutButton());

			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
			expect(screen.queryAllByRole("tab")).toHaveLength(0);
			await expect(readTokenPair()).resolves.toBeNull();
			expect(queryClient.getQueryData(queryKeys.lessonPlans)).toBeUndefined();
		});

		it("sends the refresh token to the backend to be invalidated", async () => {
			await openProfile();

			await fireEvent.press(signOutButton());
			await screen.findByRole("header", { name: "Bem-Vindo" });

			expect(api.requestsTo("POST", "/auth/logout/")[0].body).toEqual({
				refresh: TOKEN_PAIR.refresh,
			});
		});

		it("signs out all the same without network", async () => {
			api.failNetwork("POST", "/auth/logout/");
			await openProfile();

			await fireEvent.press(signOutButton());

			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			await expect(readTokenPair()).resolves.toBeNull();
		});

		it("blocks the button and shows progress while signing out", async () => {
			const logoutGate = deferred<FakeApiResponse>();
			api.on("POST", "/auth/logout/", () => logoutGate.promise);
			await openProfile();

			await fireEvent.press(signOutButton());

			await waitFor(() => expect(signOutButton()).toBeDisabled());
			expect(signOutButton().props.accessibilityState).toMatchObject({
				busy: true,
			});
			logoutGate.resolve({ status: 204 });
			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
		});

		it("stays on the screen, with the button usable again, when the session cannot be removed", async () => {
			await openProfile();
			jest
				.mocked(SecureStore.deleteItemAsync)
				.mockRejectedValueOnce(new Error("keystore unavailable"));

			await fireEvent.press(signOutButton());

			await waitFor(() => expect(signOutButton()).toBeEnabled());
			expect(
				screen.getByRole("header", { name: "Componentes" }),
			).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: "Bem-Vindo" })).toBeNull();
		});
	});
});
