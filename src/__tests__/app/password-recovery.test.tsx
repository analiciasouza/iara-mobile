import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import { StatusBar } from "expo-status-bar";

import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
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
const EMAIL = "ana@escola.br";
const STRONG_PASSWORD = "Senha@123";
const PASSWORD_RULE_LABELS = [
	"Mínimo de 8 caracteres",
	"Uma letra maiúscula",
	"Uma letra minúscula",
	"Um número",
	"Um caractere especial (@, #, %, &, $)",
];
const RESET_PATH = "/auth/password/reset/";
const CONFIRM_PATH = "/auth/password/reset/confirm/";
const UID = "MGIwZjNjMWU";
const TOKEN = "d0k1-4f3a9c";
const NEW_PASSWORD_URL = `/new-password?uid=${UID}&token=${TOKEN}`;

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é uma
// promise, entregaria o resultado dela, sem `getPathname`.
async function open(initialUrl: string) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	await screen.findAllByRole("header");
	return { router };
}

function header(name: string) {
	return screen.findByRole("header", { name });
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function statusBarStyles() {
	return jest.mocked(StatusBar).mock.calls.map(([props]) => props.style);
}

describe("password recovery screens", () => {
	let api: FakeApi;

	beforeEach(() => {
		api = installFakeApi();
		api.on("POST", RESET_PATH, () => ({ status: 204 }));
		api.on("POST", CONFIRM_PATH, () => ({ status: 204 }));
		jest.mocked(StatusBar).mockClear();
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
	});

	describe("forgot password", () => {
		function emailField() {
			return screen.getByLabelText("Digite seu e-mail.");
		}

		it("shows the texts of the design", async () => {
			await open("/forgot-password");

			expect(await header("Esqueceu a senha?")).toBeOnTheScreen();
			expect(screen.getByRole("image", { name: "IARA" })).toBeOnTheScreen();
			expect(
				screen.getByText(
					"Digite o e-mail cadastrado e enviaremos o link para você criar uma nova senha.",
				),
			).toBeOnTheScreen();
			expect(screen.getByText("Digite seu e-mail.")).toBeOnTheScreen();
			expect(button("Enviar")).toBeOnTheScreen();
			expect(button("Voltar")).toBeOnTheScreen();
		});

		it("declares the dark status bar", async () => {
			await open("/forgot-password");

			expect(statusBarStyles()).toContain("dark");
			expect(statusBarStyles()).not.toContain("light");
		});

		it("asks for the e-mail when it is empty", async () => {
			const { router } = await open("/forgot-password");

			await fireEvent.press(button("Enviar"));

			expect(await screen.findByText("Informe seu e-mail")).toBeOnTheScreen();
			expect(emailField()).toHaveProp(
				"accessibilityHint",
				"Informe seu e-mail",
			);
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("refuses an e-mail that is not an e-mail", async () => {
			const { router } = await open("/forgot-password");

			await fireEvent.changeText(emailField(), "ana.escola");
			await fireEvent.press(button("Enviar"));

			expect(
				await screen.findByText(
					"Informe um e-mail válido, como nome@escola.com",
				),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("disables the button and shows progress while the request is on its way", async () => {
			const gate = deferred<FakeApiResponse>();
			api.on("POST", RESET_PATH, () => gate.promise);
			await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent.press(button("Enviar"));

			await waitFor(() => expect(button("Enviar")).toBeDisabled());
			expect(button("Enviar").props.accessibilityState).toMatchObject({
				busy: true,
			});

			await act(async () => gate.resolve({ status: 204 }));

			expect(await header("Email enviado")).toBeOnTheScreen();
		});

		it("asks the API for the link, without a session, and opens the e-mail sent screen", async () => {
			const { router } = await open("/forgot-password");
			await fireEvent.changeText(emailField(), `  ${EMAIL} `);

			await fireEvent.press(button("Enviar"));

			expect(await header("Email enviado")).toBeOnTheScreen();
			expect(screen.getByText(EMAIL)).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/email-sent");
			const [request] = api.requestsTo("POST", RESET_PATH);
			expect(request.body).toEqual({ email: EMAIL });
			expect(request.authorization).toBeUndefined();
		});

		it("shows the field error the backend sends, and stays with the e-mail typed", async () => {
			api.on("POST", RESET_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					email: ["Informe um endereço de e-mail válido."],
				}),
			);
			const { router } = await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent.press(button("Enviar"));

			expect(
				await screen.findByText("Informe um endereço de e-mail válido."),
			).toBeOnTheScreen();
			expect(emailField()).toHaveProp("value", EMAIL);
			// O único alerta é o do campo: nada vai para o alerta do formulário.
			expect(screen.getAllByRole("alert")).toHaveLength(1);
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("shows the message of the backend when the requests are limited", async () => {
			api.on("POST", RESET_PATH, () =>
				errorResponse(
					429,
					"RATE_LIMITED",
					"Muitas tentativas. Aguarde alguns minutos.",
				),
			);
			await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent.press(button("Enviar"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Muitas tentativas. Aguarde alguns minutos.",
			);
		});

		it("says there is no connection and keeps the e-mail typed", async () => {
			api.failNetwork("POST", RESET_PATH);
			const { router } = await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent.press(button("Enviar"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(emailField()).toHaveProp("value", EMAIL);
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("sends from the keyboard of the e-mail field", async () => {
			await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent(emailField(), "submitEditing");

			expect(await header("Email enviado")).toBeOnTheScreen();
		});

		it("goes back to the login when Voltar is pressed", async () => {
			const { router } = await open("/login");
			await fireEvent.press(
				screen.getByRole("link", { name: "Esqueci minha senha" }),
			);
			await header("Esqueceu a senha?");

			await fireEvent.press(button("Voltar"));

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/login");
		});
	});

	describe("e-mail sent", () => {
		const emailSentUrl = `/email-sent?email=${encodeURIComponent(EMAIL)}`;

		it("shows the texts of the design and the e-mail the link went to", async () => {
			await open(emailSentUrl);

			expect(await header("Email enviado")).toBeOnTheScreen();
			expect(
				screen.getByText("Enviamos um link de confirmação para:"),
			).toBeOnTheScreen();
			expect(screen.getByText(EMAIL)).toBeOnTheScreen();
			expect(
				screen.getByText(
					"Por favor, verifique sua caixa de entrada e clique no link para ativar sua conta.",
				),
			).toBeOnTheScreen();
			expect(screen.getByText("Não recebeu o email?")).toBeOnTheScreen();
			expect(button("Clique aqui para reenviar")).toBeOnTheScreen();
			expect(button("Voltar")).toBeOnTheScreen();
		});

		it("shows no logo, as in the design", async () => {
			await open(emailSentUrl);

			expect(screen.queryByRole("image")).not.toBeOnTheScreen();
		});

		it("declares the dark status bar", async () => {
			await open(emailSentUrl);

			expect(statusBarStyles()).toContain("dark");
			expect(statusBarStyles()).not.toContain("light");
		});

		it("says nothing about resending before the person asks for it", async () => {
			await open(emailSentUrl);

			expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
		});

		it("blocks a second resend while the first is on its way, then confirms it", async () => {
			const gate = deferred<FakeApiResponse>();
			api.on("POST", RESET_PATH, () => gate.promise);
			await open(emailSentUrl);

			await fireEvent.press(button("Clique aqui para reenviar"));

			await waitFor(() =>
				expect(button("Clique aqui para reenviar")).toBeDisabled(),
			);
			await act(async () => gate.resolve({ status: 204 }));
			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Link reenviado. Confira sua caixa de entrada.",
			);
			expect(button("Clique aqui para reenviar")).toBeEnabled();
			expect(api.requestsTo("POST", RESET_PATH)[0].body).toEqual({
				email: EMAIL,
			});
		});

		it("says why the link was not resent when the request fails", async () => {
			api.on("POST", RESET_PATH, () =>
				errorResponse(429, "RATE_LIMITED", "Muitas tentativas."),
			);
			await open(emailSentUrl);

			await fireEvent.press(button("Clique aqui para reenviar"));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Muitas tentativas.",
			);
		});

		it("has no provisional button to simulate the link anymore", async () => {
			await open(emailSentUrl);

			expect(
				screen.queryByRole("button", {
					name: "Simular abertura do link (provisório)",
				}),
			).toBeNull();
		});

		it("goes back to the forgot password screen when Voltar is pressed", async () => {
			const { router } = await open("/forgot-password");
			await fireEvent.changeText(
				screen.getByLabelText("Digite seu e-mail."),
				EMAIL,
			);
			await fireEvent.press(button("Enviar"));
			await header("Email enviado");

			await fireEvent.press(button("Voltar"));

			expect(await header("Esqueceu a senha?")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("sends the person back to inform the e-mail when the screen opens without one", async () => {
			const { router } = await open("/email-sent");

			expect(await header("Esqueceu a senha?")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/forgot-password");
		});
	});

	describe("new password", () => {
		function passwordField() {
			return screen.getByLabelText("Crie uma senha forte");
		}

		function confirmationField() {
			return screen.getByLabelText("Confirme sua senha");
		}

		async function fillAndSubmit(password: string, confirmation = password) {
			await fireEvent.changeText(passwordField(), password);
			await fireEvent.changeText(confirmationField(), confirmation);
			await fireEvent.press(button("Criar nova senha"));
		}

		it("shows the texts of the design", async () => {
			await open(NEW_PASSWORD_URL);

			expect(await header("Nova senha")).toBeOnTheScreen();
			expect(screen.getByText("Crie uma senha forte")).toBeOnTheScreen();
			expect(screen.getByText("Confirme sua senha")).toBeOnTheScreen();
			for (const label of PASSWORD_RULE_LABELS) {
				expect(screen.getByText(label)).toBeOnTheScreen();
			}
			expect(button("Criar nova senha")).toBeOnTheScreen();
			expect(button("Cancelar")).toBeOnTheScreen();
			expect(button("Voltar")).toBeOnTheScreen();
		});

		it("declares the dark status bar", async () => {
			await open(NEW_PASSWORD_URL);

			expect(statusBarStyles()).toContain("dark");
			expect(statusBarStyles()).not.toContain("light");
		});

		it("hides both passwords and has no eye, as in the design", async () => {
			await open(NEW_PASSWORD_URL);

			expect(passwordField()).toHaveProp("secureTextEntry", true);
			expect(confirmationField()).toHaveProp("secureTextEntry", true);
			expect(
				screen.queryByRole("button", { name: "Mostrar senha" }),
			).not.toBeOnTheScreen();
		});

		it("marks each requirement as met while the password is typed", async () => {
			await open(NEW_PASSWORD_URL);

			await fireEvent.changeText(passwordField(), STRONG_PASSWORD);

			for (const label of PASSWORD_RULE_LABELS) {
				expect(screen.getByLabelText(`${label}: atendido`)).toBeOnTheScreen();
			}
		});

		it("sends the person to ask for a new link when the screen opens without uid and token", async () => {
			const { router } = await open("/new-password");

			expect(await header("Esqueceu a senha?")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/forgot-password");
		});

		it("asks for both fields when they are empty", async () => {
			const { router } = await open(NEW_PASSWORD_URL);

			await fireEvent.press(button("Criar nova senha"));

			expect(await screen.findByText("Informe a nova senha")).toBeOnTheScreen();
			expect(screen.getByText("Confirme a nova senha")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/new-password");
			expect(api.requestsTo("POST", CONFIRM_PATH)).toHaveLength(0);
		});

		it("refuses a password that does not meet the requirements", async () => {
			await open(NEW_PASSWORD_URL);

			await fillAndSubmit("senha");

			expect(
				await screen.findByText(
					"A senha precisa atender a todos os requisitos da lista",
				),
			).toBeOnTheScreen();
			expect(passwordField()).toHaveProp(
				"accessibilityHint",
				"A senha precisa atender a todos os requisitos da lista",
			);
		});

		it("refuses a confirmation that differs from the password", async () => {
			await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD, "Senha@124");

			expect(
				await screen.findByText(
					"As senhas não são iguais. Digite a mesma senha nos dois campos",
				),
			).toBeOnTheScreen();
		});

		it("disables the button and shows progress while the request is on its way", async () => {
			const gate = deferred<FakeApiResponse>();
			api.on("POST", CONFIRM_PATH, () => gate.promise);
			await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD);

			await waitFor(() => expect(button("Criar nova senha")).toBeDisabled());
			expect(button("Criar nova senha").props.accessibilityState).toMatchObject(
				{ busy: true },
			);

			await act(async () => gate.resolve({ status: 204 }));

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
		});

		it("sends the uid and the token of the link, without a session, and goes to the login with the notice", async () => {
			const { router } = await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD);

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(screen.getByRole("alert")).toHaveTextContent(
				"Senha alterada. Entre com a nova senha.",
			);
			expect(router.getPathname()).toBe("/login");
			const [request] = api.requestsTo("POST", CONFIRM_PATH);
			expect(request.body).toEqual({
				uid: UID,
				token: TOKEN,
				new_password: STRONG_PASSWORD,
			});
			expect(request.authorization).toBeUndefined();
		});

		it("sends from the keyboard of the confirmation field", async () => {
			await open(NEW_PASSWORD_URL);
			await fireEvent.changeText(passwordField(), STRONG_PASSWORD);
			await fireEvent.changeText(confirmationField(), STRONG_PASSWORD);

			await fireEvent(confirmationField(), "submitEditing");

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
		});

		it("shows on the password field the rules the backend refused", async () => {
			api.on("POST", CONFIRM_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					new_password: ["Esta senha é muito comum."],
				}),
			);
			await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD);

			expect(
				await screen.findByText("Esta senha é muito comum."),
			).toBeOnTheScreen();
			expect(passwordField()).toHaveProp(
				"accessibilityHint",
				"Esta senha é muito comum.",
			);
			expect(screen.getAllByRole("alert")).toHaveLength(1);
			expect(passwordField()).toHaveProp("value", STRONG_PASSWORD);
		});

		it("says the link is invalid or expired in the alert of the form", async () => {
			api.on("POST", CONFIRM_PATH, () =>
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					token: ["Link inválido ou expirado."],
				}),
			);
			const { router } = await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Link inválido ou expirado.",
			);
			expect(router.getPathname()).toBe("/new-password");
		});

		it("says there is no connection and keeps what was typed", async () => {
			api.failNetwork("POST", CONFIRM_PATH);
			await open(NEW_PASSWORD_URL);

			await fillAndSubmit(STRONG_PASSWORD);

			expect(await screen.findByRole("alert")).toHaveTextContent(
				OFFLINE_MESSAGE,
			);
			expect(confirmationField()).toHaveProp("value", STRONG_PASSWORD);
		});

		it("goes to the login, without the notice, when Cancelar is pressed", async () => {
			const { router } = await open(NEW_PASSWORD_URL);

			await fireEvent.press(button("Cancelar"));

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/login");
			expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
		});

		it("goes to the login when Voltar is pressed on the screen opened by the link", async () => {
			const { router } = await open(NEW_PASSWORD_URL);

			await fireEvent.press(button("Voltar"));

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/login");
		});
	});
});
