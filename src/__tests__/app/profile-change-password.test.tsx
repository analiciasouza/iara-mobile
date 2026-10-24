import AsyncStorage from "@react-native-async-storage/async-storage";
import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	renderRouter,
	screen,
	waitFor,
} from "expo-router/testing-library";

import { clearTokenPair, saveTokenPair } from "@/auth/token-storage";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { OFFLINE_MESSAGE } from "@/lib/api-error-message";
import { queryClient } from "@/lib/query-client";
import {
	deferred,
	errorResponse,
	type FakeApi,
	type FakeApiResponse,
	installFakeApi,
} from "@/test-support/fake-api";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const PASSWORD_PATH = "/auth/password/";
const SCREEN_TITLE = "Alterar Senha";
const SUBMIT_LABEL = "Salvar alterações";
const CURRENT_PASSWORD = "Antiga@123";
const STRONG_PASSWORD = "Senha@123";
const PASSWORD_RULE_LABELS = [
	"Mínimo de 8 caracteres",
	"Uma letra maiúscula",
	"Uma letra minúscula",
	"Um número",
	"Um caractere especial (@, #, %, &, $)",
];

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function open(initialUrl: string, header: string) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	await screen.findByRole("header", { name: header });
	return { router };
}

// Chega à tela pelo caminho de verdade, para Configurações estar na pilha na hora de voltar.
async function openFromSettings() {
	const opened = await open("/profile/settings", "Informações");
	await fireEvent.press(screen.getByRole("link", { name: SCREEN_TITLE }));
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return opened;
}

function currentPasswordField() {
	return screen.getByLabelText("Senha atual");
}

function newPasswordField() {
	return screen.getByLabelText("Nova senha");
}

function confirmationField() {
	return screen.getByLabelText("Confirmar nova senha");
}

function submitButton() {
	return screen.getByRole("button", { name: SUBMIT_LABEL });
}

async function fill(
	newPassword = STRONG_PASSWORD,
	confirmation = newPassword,
	currentPassword = CURRENT_PASSWORD,
) {
	await fireEvent.changeText(currentPasswordField(), currentPassword);
	await fireEvent.changeText(newPasswordField(), newPassword);
	await fireEvent.changeText(confirmationField(), confirmation);
}

async function fillAndSubmit(newPassword?: string, confirmation?: string) {
	await fill(newPassword, confirmation);
	await fireEvent.press(submitButton());
}

describe("change password screen", () => {
	let api: FakeApi;

	beforeEach(async () => {
		api = installFakeApi();
		api.on("POST", PASSWORD_PATH, () => ({ status: 204 }));
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		await queryClient.cancelQueries();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	it("shows the three fields, the requirements of the new password and the button", async () => {
		await open("/profile/change-password", SCREEN_TITLE);

		expect(currentPasswordField()).toHaveProp("secureTextEntry", true);
		expect(newPasswordField()).toHaveProp("secureTextEntry", true);
		expect(confirmationField()).toHaveProp("secureTextEntry", true);
		for (const label of PASSWORD_RULE_LABELS) {
			expect(screen.getByLabelText(`${label}: pendente`)).toBeOnTheScreen();
		}
		expect(submitButton()).toBeEnabled();
	});

	it("marks the requirements while the new password is typed", async () => {
		await open("/profile/change-password", SCREEN_TITLE);

		await fireEvent.changeText(newPasswordField(), STRONG_PASSWORD);

		for (const label of PASSWORD_RULE_LABELS) {
			expect(screen.getByLabelText(`${label}: atendido`)).toBeOnTheScreen();
		}
	});

	it("asks for every field when they are empty, without calling the API", async () => {
		await open("/profile/change-password", SCREEN_TITLE);

		await fireEvent.press(submitButton());

		expect(await screen.findByText("Informe a senha atual")).toBeOnTheScreen();
		expect(screen.getByText("Informe a nova senha")).toBeOnTheScreen();
		expect(screen.getByText("Confirme a nova senha")).toBeOnTheScreen();
		expect(api.requestsTo("POST", PASSWORD_PATH)).toHaveLength(0);
	});

	it("refuses a new password that does not meet the requirements", async () => {
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit("senha");

		expect(
			await screen.findByText(
				"A senha precisa atender a todos os requisitos da lista",
			),
		).toBeOnTheScreen();
	});

	it("refuses a confirmation that differs from the new password", async () => {
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit(STRONG_PASSWORD, "Senha@124");

		expect(
			await screen.findByText(
				"As senhas não são iguais. Digite a mesma senha nos dois campos",
			),
		).toBeOnTheScreen();
	});

	it("sends both passwords with the session and goes back to Configurações with the notice", async () => {
		const { router } = await openFromSettings();

		await fillAndSubmit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Senha alterada.",
		);
		expect(router.getPathname()).toBe("/profile/settings");
		expect(screen.queryByRole("header", { name: SCREEN_TITLE })).toBeNull();
		const [request] = api.requestsTo("POST", PASSWORD_PATH);
		expect(request.body).toEqual({
			current_password: CURRENT_PASSWORD,
			new_password: STRONG_PASSWORD,
		});
		expect(request.authorization).toBe(`Bearer ${TOKEN_PAIR.access}`);
	});

	it("goes to Configurações with the notice when opened directly by a link", async () => {
		const { router } = await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Senha alterada.",
		);
		expect(router.getPathname()).toBe("/profile/settings");
	});

	it("sends from the keyboard of the confirmation field", async () => {
		await open("/profile/change-password", SCREEN_TITLE);
		await fill();

		await fireEvent(confirmationField(), "submitEditing");

		await waitFor(() =>
			expect(api.requestsTo("POST", PASSWORD_PATH)).toHaveLength(1),
		);
	});

	it("disables the button and shows progress while the change is on its way", async () => {
		const gate = deferred<FakeApiResponse>();
		api.on("POST", PASSWORD_PATH, () => gate.promise);
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		await waitFor(() => expect(submitButton()).toBeDisabled());
		expect(submitButton().props.accessibilityState).toMatchObject({
			busy: true,
		});

		await act(async () => gate.resolve({ status: 204 }));

		expect(
			await screen.findByRole("header", { name: "Informações" }),
		).toBeOnTheScreen();
	});

	it("shows the wrong current password on its field and keeps what was typed", async () => {
		api.on("POST", PASSWORD_PATH, () =>
			errorResponse(400, "VALIDATION", "Dados inválidos.", {
				current_password: ["Senha atual incorreta."],
			}),
		);
		const { router } = await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(await screen.findByText("Senha atual incorreta.")).toBeOnTheScreen();
		expect(currentPasswordField()).toHaveProp(
			"accessibilityHint",
			"Senha atual incorreta.",
		);
		expect(newPasswordField()).toHaveProp("value", STRONG_PASSWORD);
		expect(router.getPathname()).toBe("/profile/change-password");
	});

	it("shows on the new password field the rules the backend refused", async () => {
		api.on("POST", PASSWORD_PATH, () =>
			errorResponse(400, "VALIDATION", "Dados inválidos.", {
				new_password: ["Esta senha é muito comum."],
			}),
		);
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(
			await screen.findByText("Esta senha é muito comum."),
		).toBeOnTheScreen();
		expect(newPasswordField()).toHaveProp(
			"accessibilityHint",
			"Esta senha é muito comum.",
		);
	});

	it("shows in the alert of the form an error without a field of its own", async () => {
		api.on("POST", PASSWORD_PATH, () =>
			errorResponse(400, "VALIDATION", "Dados inválidos.", {
				non_field_errors: ["A nova senha deve ser diferente da atual."],
			}),
		);
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(
			await screen.findByText("A nova senha deve ser diferente da atual."),
		).toBeOnTheScreen();
	});

	it("shows the message of the backend when the attempts are limited", async () => {
		api.on("POST", PASSWORD_PATH, () =>
			errorResponse(
				429,
				"RATE_LIMITED",
				"Muitas tentativas. Aguarde alguns minutos.",
			),
		);
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(
			await screen.findByText("Muitas tentativas. Aguarde alguns minutos."),
		).toBeOnTheScreen();
	});

	it("says there is no connection when the request cannot leave, keeping what was typed", async () => {
		api.failNetwork("POST", PASSWORD_PATH);
		await open("/profile/change-password", SCREEN_TITLE);

		await fillAndSubmit();

		expect(await screen.findByText(OFFLINE_MESSAGE)).toBeOnTheScreen();
		expect(currentPasswordField()).toHaveProp("value", CURRENT_PASSWORD);
	});

	it("disables the button and warns without connection, keeping the fields editable", async () => {
		await act(async () => onlineManager.setOnline(false));
		await open("/profile/change-password", SCREEN_TITLE);

		expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		expect(submitButton()).toBeDisabled();

		await fill();

		expect(newPasswordField()).toHaveProp("value", STRONG_PASSWORD);
	});

	it("goes back to Configurações from the back arrow", async () => {
		const { router } = await openFromSettings();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/profile/settings");
		expect(screen.queryByRole("alert")).toBeNull();
	});
});
