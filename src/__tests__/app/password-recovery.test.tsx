import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";
import { StatusBar } from "expo-status-bar";

import { queryClient } from "@/lib/query-client";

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
const SIMULATE_LINK_LABEL = "Simular abertura do link (provisório)";
const fetchSpy = jest.fn();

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

describe("password recovery screens (mocked)", () => {
	beforeEach(() => {
		fetchSpy.mockReset();
		globalThis.fetch = fetchSpy;
		jest.mocked(StatusBar).mockClear();
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		// Nenhuma das três telas pode falar com a rede: não há endpoint de recuperação de senha.
		expect(fetchSpy).not.toHaveBeenCalled();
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
			await open("/forgot-password");
			await fireEvent.changeText(emailField(), EMAIL);

			await fireEvent.press(button("Enviar"));

			await waitFor(() => expect(button("Enviar")).toBeDisabled());
			expect(button("Enviar").props.accessibilityState).toMatchObject({
				busy: true,
			});
			expect(await header("Email enviado")).toBeOnTheScreen();
		});

		it("opens the e-mail sent screen with the typed e-mail", async () => {
			const { router } = await open("/forgot-password");
			await fireEvent.changeText(emailField(), `  ${EMAIL} `);

			await fireEvent.press(button("Enviar"));

			expect(await header("Email enviado")).toBeOnTheScreen();
			expect(screen.getByText(EMAIL)).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/email-sent");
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
			await open(emailSentUrl);

			await fireEvent.press(button("Clique aqui para reenviar"));

			await waitFor(() =>
				expect(button("Clique aqui para reenviar")).toBeDisabled(),
			);
			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Link reenviado. Confira sua caixa de entrada.",
			);
			expect(button("Clique aqui para reenviar")).toBeEnabled();
		});

		it("opens the new password screen from the provisional button that simulates the link", async () => {
			const { router } = await open(emailSentUrl);

			await fireEvent.press(button(SIMULATE_LINK_LABEL));

			expect(await header("Nova senha")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/new-password");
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

		function ruleStates() {
			return PASSWORD_RULE_LABELS.map(
				(label) =>
					screen.getByLabelText(new RegExp(`^${escapeRegExp(label)}: `)).props
						.accessibilityLabel,
			);
		}

		function escapeRegExp(text: string) {
			return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
		}

		// Chega à tela pelo caminho de verdade, para o login estar na pilha na hora de voltar.
		async function openFromLogin() {
			const { router } = await open("/login");
			await fireEvent.press(
				screen.getByRole("link", { name: "Esqueci minha senha" }),
			);
			await header("Esqueceu a senha?");
			await fireEvent.changeText(
				screen.getByLabelText("Digite seu e-mail."),
				EMAIL,
			);
			await fireEvent.press(button("Enviar"));
			await header("Email enviado");
			await fireEvent.press(button(SIMULATE_LINK_LABEL));
			await header("Nova senha");
			return { router };
		}

		async function fillAndSubmit(password: string, confirmation = password) {
			await fireEvent.changeText(passwordField(), password);
			await fireEvent.changeText(confirmationField(), confirmation);
			await fireEvent.press(button("Criar nova senha"));
		}

		it("shows the texts of the design", async () => {
			await open("/new-password");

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
			await open("/new-password");

			expect(statusBarStyles()).toContain("dark");
			expect(statusBarStyles()).not.toContain("light");
		});

		it("hides both passwords and has no eye, as in the design", async () => {
			await open("/new-password");

			expect(passwordField()).toHaveProp("secureTextEntry", true);
			expect(confirmationField()).toHaveProp("secureTextEntry", true);
			expect(
				screen.queryByRole("button", { name: "Mostrar senha" }),
			).not.toBeOnTheScreen();
		});

		it("starts with every requirement pending, said in words", async () => {
			await open("/new-password");

			expect(ruleStates()).toEqual(
				PASSWORD_RULE_LABELS.map((label) => `${label}: pendente`),
			);
		});

		it("marks each requirement as met while the password is typed", async () => {
			await open("/new-password");

			await fireEvent.changeText(passwordField(), "senha1");

			expect(ruleStates()).toEqual([
				"Mínimo de 8 caracteres: pendente",
				"Uma letra maiúscula: pendente",
				"Uma letra minúscula: atendido",
				"Um número: atendido",
				"Um caractere especial (@, #, %, &, $): pendente",
			]);
		});

		it("marks every requirement as met with a strong password", async () => {
			await open("/new-password");

			await fireEvent.changeText(passwordField(), STRONG_PASSWORD);

			expect(ruleStates()).toEqual(
				PASSWORD_RULE_LABELS.map((label) => `${label}: atendido`),
			);
		});

		it("asks for both fields when they are empty", async () => {
			const { router } = await open("/new-password");

			await fireEvent.press(button("Criar nova senha"));

			expect(await screen.findByText("Informe a nova senha")).toBeOnTheScreen();
			expect(screen.getByText("Confirme a nova senha")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/new-password");
		});

		it("refuses a password that does not meet the requirements", async () => {
			const { router } = await open("/new-password");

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
			expect(router.getPathname()).toBe("/new-password");
		});

		it("refuses a confirmation that differs from the password", async () => {
			const { router } = await open("/new-password");

			await fillAndSubmit(STRONG_PASSWORD, "Senha@124");

			expect(
				await screen.findByText(
					"As senhas não são iguais. Digite a mesma senha nos dois campos",
				),
			).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/new-password");
		});

		it("disables the button and shows progress while the request is on its way", async () => {
			await openFromLogin();

			await fillAndSubmit(STRONG_PASSWORD);

			await waitFor(() => expect(button("Criar nova senha")).toBeDisabled());
			expect(button("Criar nova senha").props.accessibilityState).toMatchObject(
				{
					busy: true,
				},
			);
			expect(await header("Bem-Vindo")).toBeOnTheScreen();
		});

		it("goes back to the login and says the password was changed", async () => {
			const { router } = await openFromLogin();

			await fillAndSubmit(STRONG_PASSWORD);

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(screen.getByRole("alert")).toHaveTextContent(
				"Senha alterada. Entre com a nova senha.",
			);
			expect(router.getPathname()).toBe("/login");
			expect(screen.queryByRole("header", { name: "Nova senha" })).toBeNull();
		});

		it("sends from the keyboard of the confirmation field", async () => {
			await openFromLogin();
			await fireEvent.changeText(passwordField(), STRONG_PASSWORD);
			await fireEvent.changeText(confirmationField(), STRONG_PASSWORD);

			await fireEvent(confirmationField(), "submitEditing");

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
		});

		it("goes back to the login, without the notice, when Cancelar is pressed", async () => {
			const { router } = await openFromLogin();

			await fireEvent.press(button("Cancelar"));

			expect(await header("Bem-Vindo")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/login");
			expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
		});

		it("goes back to the e-mail sent screen when Voltar is pressed", async () => {
			const { router } = await openFromLogin();

			await fireEvent.press(button("Voltar"));

			expect(await header("Email enviado")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/email-sent");
		});
	});
});
