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

import { queryKeys } from "@/api/query-keys";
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
const ME_PATH = "/auth/me/";
const SCREEN_TITLE = "Alterar Meus Dados";
const SUBMIT_LABEL = "Salvar alterações";
const LOADING_LABEL = "Carregando seus dados";
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "ana.souza@escola.br",
	name: "Ana Lúcia Souza",
	role: "TEACHER",
	is_active: true,
	memberships: [],
	photo: null,
};
const NEW_NAME = "Ana Souza";

// Devolvido dentro de um objeto: uma função `async` que devolvesse o próprio `router`, que é
// uma promise, entregaria o resultado dela, sem `getPathname`.
async function open(initialUrl: string, header: string) {
	const router = renderRouter(APP_DIRECTORY, { initialUrl });
	await router;
	await screen.findByRole("header", { name: header });
	return { router };
}

async function openLoaded() {
	const opened = await open("/profile/edit-details", SCREEN_TITLE);
	await screen.findByLabelText("Nome");
	return opened;
}

// Chega à tela pelo caminho de verdade, para Configurações estar na pilha na hora de voltar.
async function openFromSettings() {
	const opened = await open("/profile/settings", "Informações");
	await fireEvent.press(screen.getByRole("link", { name: SCREEN_TITLE }));
	await screen.findByLabelText("Nome");
	return opened;
}

function nameField() {
	return screen.getByLabelText("Nome");
}

function submitButton() {
	return screen.getByRole("button", { name: SUBMIT_LABEL });
}

async function rename(name: string) {
	await fireEvent.changeText(nameField(), name);
	await fireEvent.press(submitButton());
}

describe("edit details screen", () => {
	let api: FakeApi;

	beforeEach(async () => {
		api = installFakeApi();
		api.on("GET", ME_PATH, () => ({ status: 200, body: TEACHER }));
		api.on("PATCH", ME_PATH, () => ({
			status: 200,
			body: { ...TEACHER, name: NEW_NAME },
		}));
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

	it("opens with the name of the user in the field", async () => {
		await openLoaded();

		expect(nameField()).toHaveProp("value", TEACHER.name);
		expect(submitButton()).toBeEnabled();
	});

	it("announces the loading until the user arrives", async () => {
		const gate = deferred<FakeApiResponse>();
		api.on("GET", ME_PATH, () => gate.promise);
		await open("/profile/edit-details", SCREEN_TITLE);

		expect(
			await screen.findByRole("progressbar", { name: LOADING_LABEL }),
		).toBeOnTheScreen();

		await act(async () => gate.resolve({ status: 200, body: TEACHER }));

		expect(await screen.findByLabelText("Nome")).toHaveProp(
			"value",
			TEACHER.name,
		);
	});

	it("shows the error with a way to try again when the user cannot be loaded", async () => {
		api.on("GET", ME_PATH, () =>
			errorResponse(403, "FORBIDDEN", "Você não tem acesso."),
		);
		await open("/profile/edit-details", SCREEN_TITLE);

		expect(await screen.findByText("Você não tem acesso.")).toBeOnTheScreen();

		api.on("GET", ME_PATH, () => ({ status: 200, body: TEACHER }));
		await fireEvent.press(
			screen.getByRole("button", { name: "Tentar novamente" }),
		);

		expect(await screen.findByLabelText("Nome")).toBeOnTheScreen();
	});

	it("asks for the name when it is left blank, without calling the API", async () => {
		await openLoaded();

		await rename("   ");

		expect(await screen.findByText("Informe seu nome")).toBeOnTheScreen();
		expect(api.requestsTo("PATCH", ME_PATH)).toHaveLength(0);
	});

	it("sends only the trimmed name and goes back to Configurações with the notice", async () => {
		const { router } = await openFromSettings();

		await rename(`  ${NEW_NAME} `);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Seus dados foram atualizados.",
		);
		expect(router.getPathname()).toBe("/profile/settings");
		const [request] = api.requestsTo("PATCH", ME_PATH);
		expect(request.body).toEqual({ name: NEW_NAME });
		expect(request.authorization).toBe(`Bearer ${TOKEN_PAIR.access}`);
	});

	it("updates the cached user from the response, without asking for it again", async () => {
		await openFromSettings();
		const userRequestsBefore = api.requestsTo("GET", ME_PATH).length;

		await rename(NEW_NAME);

		await screen.findByRole("alert");
		expect(queryClient.getQueryData(queryKeys.me)).toEqual({
			...TEACHER,
			name: NEW_NAME,
		});
		expect(api.requestsTo("GET", ME_PATH)).toHaveLength(userRequestsBefore);
	});

	it("sends from the keyboard of the field", async () => {
		await openLoaded();
		await fireEvent.changeText(nameField(), NEW_NAME);

		await fireEvent(nameField(), "submitEditing");

		await waitFor(() =>
			expect(api.requestsTo("PATCH", ME_PATH)).toHaveLength(1),
		);
	});

	it("disables the button and shows progress while the change is on its way", async () => {
		const gate = deferred<FakeApiResponse>();
		api.on("PATCH", ME_PATH, () => gate.promise);
		await openLoaded();

		await rename(NEW_NAME);

		await waitFor(() => expect(submitButton()).toBeDisabled());
		expect(submitButton().props.accessibilityState).toMatchObject({
			busy: true,
		});

		await act(async () =>
			gate.resolve({ status: 200, body: { ...TEACHER, name: NEW_NAME } }),
		);

		expect(
			await screen.findByRole("header", { name: "Informações" }),
		).toBeOnTheScreen();
	});

	it("shows on the field the error the backend sends and keeps what was typed", async () => {
		api.on("PATCH", ME_PATH, () =>
			errorResponse(400, "VALIDATION", "Dados inválidos.", {
				name: ["Certifique-se de que o campo tenha no máximo 150 caracteres."],
			}),
		);
		const { router } = await openLoaded();

		await rename(NEW_NAME);

		expect(
			await screen.findByText(
				"Certifique-se de que o campo tenha no máximo 150 caracteres.",
			),
		).toBeOnTheScreen();
		expect(nameField()).toHaveProp("value", NEW_NAME);
		expect(router.getPathname()).toBe("/profile/edit-details");
	});

	it("shows in the alert of the form the error that is not about the name", async () => {
		api.on("PATCH", ME_PATH, () =>
			errorResponse(429, "RATE_LIMITED", "Muitas tentativas."),
		);
		await openLoaded();

		await rename(NEW_NAME);

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Muitas tentativas.",
		);
	});

	it("says there is no connection when the request cannot leave", async () => {
		api.failNetwork("PATCH", ME_PATH);
		await openLoaded();

		await rename(NEW_NAME);

		expect(await screen.findByRole("alert")).toHaveTextContent(OFFLINE_MESSAGE);
		expect(nameField()).toHaveProp("value", NEW_NAME);
	});

	it("opens from the cache without connection, with the warning and the button disabled", async () => {
		queryClient.setQueryData(queryKeys.me, TEACHER);
		await act(async () => onlineManager.setOnline(false));
		await openLoaded();

		expect(screen.getAllByLabelText(OFFLINE_NOTICE_MESSAGE)).toHaveLength(1);
		expect(nameField()).toHaveProp("value", TEACHER.name);
		expect(submitButton()).toBeDisabled();
	});

	it("goes back to Configurações from the back arrow", async () => {
		const { router } = await openFromSettings();

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/profile/settings");
	});
});
