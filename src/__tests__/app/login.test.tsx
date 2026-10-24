import AsyncStorage from "@react-native-async-storage/async-storage";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import { StatusBar } from "expo-status-bar";
import { clearTokenPair, readTokenPair } from "@/auth/token-storage";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";

jest.mock("expo-status-bar", () => ({ StatusBar: jest.fn(() => null) }));

const APP_DIRECTORY = "./src/app";
// O Início não tem título de tela: quem o identifica é a saudação, com ou sem o nome.
const HOME_GREETING = /^Olá/;
const EMAIL = "ana@escola.br";
const PASSWORD = "Senha@123";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: EMAIL,
	name: "Ana",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const INVALID_CREDENTIALS_MESSAGE =
	"E-mail ou senha incorretos. Confira os dados e tente novamente.";
const ADMIN_NOT_ALLOWED_MESSAGE =
	"Este aplicativo é para professores. Administradores devem acessar o gerenciador web.";
const PASSWORD_CHANGED_MESSAGE = "Senha alterada. Entre com a nova senha.";

function emailField() {
	return screen.getByLabelText("Digite seu e-mail");
}

function passwordField() {
	return screen.getByLabelText("Digite sua senha");
}

function submitButton() {
	return screen.getByRole("button", { name: "Entrar" });
}

async function openLogin(initialUrl = "/login") {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	await screen.findByRole("header", { name: "Bem-Vindo" });
	// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
	// uma promise, entregaria o resultado dela, sem `getPathname` e `getSegments`.
	return { router };
}

async function fillAndSubmit(email = EMAIL, password = PASSWORD) {
	await fireEvent.changeText(emailField(), email);
	await fireEvent.changeText(passwordField(), password);
	await fireEvent.press(submitButton());
}

describe("login screen", () => {
	let api: FakeApi;

	function tokenRequests() {
		return api.requestsTo("POST", "/auth/token/");
	}

	beforeEach(() => {
		api = installFakeApi();
		api.on("POST", "/auth/token/", () => ({
			status: 200,
			body: { email: EMAIL, password: PASSWORD, ...TOKEN_PAIR },
		}));
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		api.on("POST", "/auth/logout/", () => ({ status: 204 }));
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	describe("content", () => {
		it("shows the texts of the design", async () => {
			await openLogin();

			expect(screen.getByRole("image", { name: "IARA" })).toBeOnTheScreen();
			expect(
				screen.getByText(
					"Conecte-se e retome sua jornada no seu próprio ritmo.",
				),
			).toBeOnTheScreen();
			expect(screen.getByText("Digite seu e-mail")).toBeOnTheScreen();
			expect(screen.getByText("Digite sua senha")).toBeOnTheScreen();
			expect(
				screen.getByRole("link", { name: "Esqueci minha senha" }),
			).toBeOnTheScreen();
			expect(submitButton()).toBeOnTheScreen();
		});

		it("hides the password and offers the eye to show it", async () => {
			await openLogin();
			expect(passwordField()).toHaveProp("secureTextEntry", true);

			await fireEvent.press(
				screen.getByRole("button", { name: "Mostrar senha" }),
			);

			expect(passwordField()).toHaveProp("secureTextEntry", false);
		});

		it("asks for the e-mail keyboard and leaves the e-mail as typed", async () => {
			await openLogin();

			expect(emailField()).toHaveProp("keyboardType", "email-address");
			expect(emailField()).toHaveProp("autoCapitalize", "none");
		});

		it("declares the dark status bar", async () => {
			await openLogin();

			const styles = jest
				.mocked(StatusBar)
				.mock.calls.map(([props]) => props.style);
			expect(styles).toContain("dark");
			expect(styles).not.toContain("light");
		});

		it("shows no alert before anything goes wrong", async () => {
			await openLogin();

			expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
		});
	});

	describe("validation before sending", () => {
		it("asks for the e-mail and the password when both are empty", async () => {
			await openLogin();

			await fireEvent.press(submitButton());

			expect(await screen.findByText("Informe seu e-mail")).toBeOnTheScreen();
			expect(screen.getByText("Informe sua senha")).toBeOnTheScreen();
			expect(tokenRequests()).toHaveLength(0);
		});

		it("refuses an e-mail that is not an e-mail", async () => {
			await openLogin();

			await fillAndSubmit("ana.escola");

			expect(
				await screen.findByText(
					"Informe um e-mail válido, como nome@escola.com",
				),
			).toBeOnTheScreen();
			expect(tokenRequests()).toHaveLength(0);
		});

		it("lets the screen reader read the error together with the field", async () => {
			await openLogin();

			await fireEvent.press(submitButton());

			await waitFor(() =>
				expect(emailField()).toHaveProp(
					"accessibilityHint",
					"Informe seu e-mail",
				),
			);
		});
	});

	describe("signing in", () => {
		it("sends the credentials, saves the tokens and opens the app", async () => {
			const { router } = await openLogin();

			await fillAndSubmit();

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
			expect(router.getSegments()).toEqual(["(app)", "(home)"]);
			expect(tokenRequests()[0].body).toEqual({
				email: EMAIL,
				password: PASSWORD,
			});
			expect(api.requestsTo("GET", "/auth/me/")[0].authorization).toBe(
				`Bearer ${TOKEN_PAIR.access}`,
			);
			await expect(readTokenPair()).resolves.toEqual(TOKEN_PAIR);
		});

		it("ignores spaces around the e-mail", async () => {
			await openLogin();

			await fillAndSubmit(`  ${EMAIL} `);

			await screen.findByRole("header", { name: HOME_GREETING });
			expect(tokenRequests()[0].body).toMatchObject({ email: EMAIL });
		});

		it("sends the form from the keyboard of the password field", async () => {
			await openLogin();
			await fireEvent.changeText(emailField(), EMAIL);
			await fireEvent.changeText(passwordField(), PASSWORD);

			await fireEvent(passwordField(), "submitEditing");

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
		});

		it("disables the button and shows progress while the login is being sent", async () => {
			const tokenGate = deferred<FakeApiResponse>();
			api.on("POST", "/auth/token/", () => tokenGate.promise);
			await openLogin();

			await fillAndSubmit();

			await waitFor(() => expect(submitButton()).toBeDisabled());
			expect(submitButton().props.accessibilityState).toMatchObject({
				busy: true,
				disabled: true,
			});
			expect(screen.queryByText("Entrar")).not.toBeOnTheScreen();

			tokenGate.resolve(
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);
			await waitFor(() => expect(submitButton()).toBeEnabled());
			expect(screen.getByText("Entrar")).toBeOnTheScreen();
			expect(tokenRequests()).toHaveLength(1);
		});
	});

	describe("errors from the api", () => {
		it("shows an alert on the form when the credentials are wrong, without trying a refresh", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "No active account found."),
			);
			await openLogin();

			await fillAndSubmit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				INVALID_CREDENTIALS_MESSAGE,
			);
			expect(api.requestsTo("POST", "/auth/token/refresh/")).toHaveLength(0);
			expect(
				screen.getByRole("header", { name: "Bem-Vindo" }),
			).toBeOnTheScreen();
		});

		it("keeps what was typed after an error", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);
			await openLogin();

			await fillAndSubmit();
			await screen.findByRole("alert");

			expect(emailField()).toHaveProp("value", EMAIL);
			expect(passwordField()).toHaveProp("value", PASSWORD);
		});

		it("takes a validation error to its field", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					email: ["Este e-mail não está cadastrado."],
					password: ["A senha informada é muito longa."],
				}),
			);
			await openLogin();

			await fillAndSubmit();

			expect(
				await screen.findByText("Este e-mail não está cadastrado."),
			).toBeOnTheScreen();
			expect(emailField()).toHaveProp(
				"accessibilityHint",
				"Este e-mail não está cadastrado.",
			);
			expect(passwordField()).toHaveProp(
				"accessibilityHint",
				"A senha informada é muito longa.",
			);
			expect(screen.queryByText("Dados inválidos.")).not.toBeOnTheScreen();
		});

		it("shows on the form a validation error that belongs to no field", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					non_field_errors: ["Esta conta está desativada."],
				}),
			);
			await openLogin();

			await fillAndSubmit();

			expect(
				await screen.findByText("Esta conta está desativada."),
			).toBeOnTheScreen();
			expect(emailField().props.accessibilityHint).toBeUndefined();
		});

		it("says there is no connection when the network is down", async () => {
			api.failNetwork("POST", "/auth/token/");
			await openLogin();

			await fillAndSubmit();

			expect(
				await screen.findByText(
					"Sem conexão com a internet. Verifique sua rede e tente novamente.",
				),
			).toBeOnTheScreen();
		});

		it("shows the backend message for other errors and never the technical one", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(500, "INTERNAL_ERROR", "Tivemos um problema. Tente já."),
			);
			await openLogin();

			await fillAndSubmit();

			expect(
				await screen.findByText("Tivemos um problema. Tente já."),
			).toBeOnTheScreen();
			expect(screen.queryByText(/INTERNAL_ERROR|500|failed/)).toBeNull();
		});

		it("clears the alert when the form is sent again", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);
			await openLogin();
			await fillAndSubmit();
			await screen.findByText(INVALID_CREDENTIALS_MESSAGE);
			api.on("POST", "/auth/token/", () => ({
				status: 200,
				body: { email: EMAIL, password: PASSWORD, ...TOKEN_PAIR },
			}));

			await fireEvent.press(submitButton());

			expect(
				await screen.findByRole("header", { name: HOME_GREETING }),
			).toBeOnTheScreen();
		});
	});

	describe("administrator", () => {
		beforeEach(() => {
			api.on("GET", "/auth/me/", () => ({
				status: 200,
				body: { ...TEACHER, role: "ADMIN" },
			}));
		});

		it("does not open the app and says the app is for teachers", async () => {
			const { router } = await openLogin();

			await fillAndSubmit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				ADMIN_NOT_ALLOWED_MESSAGE,
			);
			expect(router.getSegments()).toEqual(["(auth)", "login"]);
		});

		it("throws the tokens away and asks the backend to invalidate the refresh", async () => {
			await openLogin();

			await fillAndSubmit();
			await screen.findByRole("alert");

			expect(api.requestsTo("POST", "/auth/logout/")[0].body).toEqual({
				refresh: TOKEN_PAIR.refresh,
			});
			await expect(readTokenPair()).resolves.toBeNull();
		});
	});

	describe("forgot password link", () => {
		it("opens the forgot password screen", async () => {
			const { router } = await openLogin();

			await fireEvent.press(
				screen.getByRole("link", { name: "Esqueci minha senha" }),
			);

			expect(
				await screen.findByRole("header", { name: "Esqueceu a senha?" }),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/forgot-password");
		});
	});

	describe("password changed notice", () => {
		it("is shown when the screen is opened after the password was changed", async () => {
			await openLogin("/login?passwordChanged=true");

			expect(screen.getByRole("alert")).toHaveTextContent(
				PASSWORD_CHANGED_MESSAGE,
			);
		});

		it("is not shown on a plain login", async () => {
			await openLogin();

			expect(
				screen.queryByText(PASSWORD_CHANGED_MESSAGE),
			).not.toBeOnTheScreen();
		});

		it("goes away once the person tries to sign in", async () => {
			api.on("POST", "/auth/token/", () =>
				errorResponse(401, "UNAUTHENTICATED", "Credenciais inválidas."),
			);
			await openLogin("/login?passwordChanged=true");

			await fillAndSubmit();

			await screen.findByText(INVALID_CREDENTIALS_MESSAGE);
			expect(
				screen.queryByText(PASSWORD_CHANGED_MESSAGE),
			).not.toBeOnTheScreen();
		});
	});
});
