import AsyncStorage from "@react-native-async-storage/async-storage";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";

import { queryKeys } from "@/api/query-keys";
import {
	clearTokenPair,
	readTokenPair,
	saveTokenPair,
} from "@/auth/token-storage";
import { UNKNOWN_APP_VERSION } from "@/lib/app-version";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";
import { COLD_WAR } from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const SETTINGS_URL = "/profile/settings";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const SIGN_OUT_CONFIRMATION_TITLE = "Deseja sair da sua conta?";
const SIGN_OUT_FAILED_MESSAGE =
	"Não foi possível sair da conta neste aparelho. Tente novamente.";

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function openSettings() {
	const router = renderRouter(APP_DIRECTORY, { initialUrl: SETTINGS_URL });
	await router;
	await screen.findByRole("header", { name: "Informações" });
	return { router };
}

const MODAL_HOST = "Modal";

type HostElement = ReturnType<typeof screen.getByRole>;

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

// O botão da tela e o da confirmação têm o mesmo nome: o da confirmação é o último desenhado.
function confirmSignOutButton() {
	const signOutButtons = screen.getAllByRole("button", { name: "Sair" });
	return signOutButtons[signOutButtons.length - 1];
}

async function confirmSignOut() {
	await fireEvent.press(button("Sair"));
	await fireEvent.press(confirmSignOutButton());
}

describe("settings screen", () => {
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

	describe("content", () => {
		it("shows the two groups of the design, with their rows", async () => {
			await openSettings();

			// O título da tela e o do primeiro grupo são o mesmo texto, como no design.
			expect(
				screen.getAllByRole("header", { name: "Configurações" }),
			).toHaveLength(2);
			expect(
				screen.getByRole("link", { name: "Alterar Senha" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: "Alterar Meus Dados" }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: "Sobre o Aplicativo" }),
			).toBeOnTheScreen();
			expect(button("Sair")).toBeOnTheScreen();
		});

		it("shows the version read from the Expo configuration, with the fallback when it has none", async () => {
			// No Jest a configuração do Expo não traz `version`: vale o texto reserva. A leitura da
			// versão em si é conferida em `src/lib/app-version.test.ts`.
			await openSettings();

			expect(
				screen.getByLabelText(`Versão: ${UNKNOWN_APP_VERSION}`),
			).toBeOnTheScreen();
		});

		it("opens Sobre o Aplicativo", async () => {
			const { router } = await openSettings();

			await fireEvent.press(
				screen.getByRole("link", { name: "Sobre o Aplicativo" }),
			);

			expect(router.getPathname()).toBe("/profile/about");
		});

		it("goes back to Meu Perfil, even when opened directly by a link", async () => {
			const { router } = await openSettings();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/profile");
			expect(
				screen.getByRole("header", { name: "Meu Perfil" }),
			).toBeOnTheScreen();
		});
	});

	describe.each([
		["Alterar Senha", "/profile/change-password"],
		["Alterar Meus Dados", "/profile/edit-details"],
	])("%s", (rowLabel, pathname) => {
		it("opens its own screen", async () => {
			const { router } = await openSettings();

			await fireEvent.press(screen.getByRole("link", { name: rowLabel }));

			expect(router.getPathname()).toBe(pathname);
			expect(
				await screen.findByRole("header", { name: rowLabel }),
			).toBeOnTheScreen();
		});
	});

	describe("success notice", () => {
		it("says nothing when opened without a notice", async () => {
			await openSettings();

			expect(screen.queryByRole("alert")).toBeNull();
		});

		it("shows the notice that came back from a change", async () => {
			const router = renderRouter(APP_DIRECTORY, {
				initialUrl: `${SETTINGS_URL}?notice=password-changed`,
			});
			await router;

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Senha alterada.",
			);
		});

		it("ignores a notice it does not know", async () => {
			const router = renderRouter(APP_DIRECTORY, {
				initialUrl: `${SETTINGS_URL}?notice=unknown`,
			});
			await router;
			await screen.findByRole("header", { name: "Informações" });

			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	describe("sign out", () => {
		it("asks for confirmation before signing out", async () => {
			await openSettings();

			await fireEvent.press(button("Sair"));

			expect(
				screen.getByRole("header", { name: SIGN_OUT_CONFIRMATION_TITLE }),
			).toBeOnTheScreen();
			expect(api.requestsTo("POST", "/auth/logout/")).toHaveLength(0);
		});

		it("stays signed in when the confirmation is canceled", async () => {
			await openSettings();

			await fireEvent.press(button("Sair"));
			await fireEvent.press(button("Cancelar"));

			expect(
				screen.queryByRole("header", { name: SIGN_OUT_CONFIRMATION_TITLE }),
			).toBeNull();
			await expect(readTokenPair()).resolves.toEqual(TOKEN_PAIR);
		});

		it("closes the confirmation with the back gesture of the system", async () => {
			await openSettings();

			await fireEvent.press(button("Sair"));
			await fireEvent(modalAround(button("Cancelar")), "requestClose");

			expect(
				screen.queryByRole("header", { name: SIGN_OUT_CONFIRMATION_TITLE }),
			).toBeNull();
			await expect(readTokenPair()).resolves.toEqual(TOKEN_PAIR);
		});

		it("goes to the login and removes the session and the cache from the device", async () => {
			const { router } = await openSettings();
			queryClient.setQueryData(queryKeys.lessonPlansAll, [COLD_WAR]);

			await confirmSignOut();

			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
			expect(screen.queryAllByRole("tab")).toHaveLength(0);
			await expect(readTokenPair()).resolves.toBeNull();
			expect(
				queryClient.getQueryData(queryKeys.lessonPlansAll),
			).toBeUndefined();
		});

		it("sends the refresh token to the backend to be invalidated", async () => {
			await openSettings();

			await confirmSignOut();
			await screen.findByRole("header", { name: "Bem-Vindo" });

			expect(api.requestsTo("POST", "/auth/logout/")[0].body).toEqual({
				refresh: TOKEN_PAIR.refresh,
			});
		});

		it("signs out all the same without network", async () => {
			api.failNetwork("POST", "/auth/logout/");
			await openSettings();

			await confirmSignOut();

			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
			await expect(readTokenPair()).resolves.toBeNull();
		});

		it("shows progress and keeps the confirmation open while signing out", async () => {
			const logoutGate = deferred<FakeApiResponse>();
			api.on("POST", "/auth/logout/", () => logoutGate.promise);
			await openSettings();

			await confirmSignOut();

			await waitFor(() => expect(confirmSignOutButton()).toBeBusy());
			await fireEvent.press(button("Cancelar"));
			expect(
				screen.getByRole("header", { name: SIGN_OUT_CONFIRMATION_TITLE }),
			).toBeOnTheScreen();

			logoutGate.resolve({ status: 204 });
			expect(
				await screen.findByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
		});

		it("stays on the screen with the reason, and lets the user try again, when the session cannot be removed", async () => {
			await openSettings();
			jest
				.mocked(SecureStore.deleteItemAsync)
				.mockRejectedValueOnce(new Error("keystore unavailable"));

			await confirmSignOut();

			expect(
				await screen.findByText(SIGN_OUT_FAILED_MESSAGE),
			).toBeOnTheScreen();
			expect(
				screen.queryByRole("header", { name: SIGN_OUT_CONFIRMATION_TITLE }),
			).toBeNull();
			expect(button("Sair")).toBeEnabled();
			expect(screen.queryByRole("header", { name: "Bem-Vindo" })).toBeNull();
		});
	});
});
