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

import type { LessonPlan } from "@/api/lesson-plans";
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
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	lessonPlanPath,
	lessonPlansPagePath,
	serveLessonPlans,
} from "@/test-support/lesson-plan-fixtures";

const APP_DIRECTORY = "./src/app";
const TOKEN_PAIR = { access: "access-token", refresh: "refresh-token" };
const TEACHER = {
	id: "0b0f3c1e-5a0c-4a53-9e7a-2f2f2a9f6d11",
	email: "alessandra@escola.br",
	name: "Alessandra",
	role: "TEACHER",
	is_active: true,
	memberships: [],
};
const MODAL_HOST = "Modal";
const SCREEN_TITLE = "Criar Plano com IARA";
const INVITATION =
	"👋 Vamos montar seu plano de aula personalizado. Basta confirmar ou ajustar os pontos abaixo:";
const SUBJECT_LABEL = "Disciplina";
const CLASS_LABEL = "Turma & ano";
const TITLE_LABEL = "Qual título da aula?";
const TOPIC_LABEL = "Qual conceito / objeto do conhecimento da aula?";
const SUBMIT_LABEL = "Gerar Plano de Aula";
const CREATED_TITLE = "Seu plano de aula está sendo criado nesse momento!";
const CREATED_MESSAGE =
	"Nossa IA está preparando seu plano de aula. Você poderá acompanhar o progresso e acessá-lo assim que estiver pronto em Planos de aula.";
const ANSWERS = {
	subject: "Biologia",
	grade: "2º ano Ensino Médio",
	title: "A Célula Viva e suas Organelas",
	topic: "Organelas celulares",
};
const LESSON_PLANS_PATH = "/lesson-plans/";
// O plano que o backend aceita, em `PENDING`, com os padrões dos campos que o app não envia.
const CREATED_PLAN: LessonPlan = {
	...BRAZIL_EMPIRE,
	...ANSWERS,
	id: "dd000000-0000-4000-8000-0000000000aa",
};

type HostElement = ReturnType<typeof screen.getByRole>;

async function openConversation() {
	const router = await renderRouter(APP_DIRECTORY, {
		initialUrl: "/lesson-plans/new",
	});
	await screen.findByRole("header", { name: SCREEN_TITLE });
	return { router };
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

async function answerEverything() {
	await fireEvent.changeText(
		screen.getByLabelText(SUBJECT_LABEL),
		ANSWERS.subject,
	);
	await fireEvent.changeText(screen.getByLabelText(CLASS_LABEL), ANSWERS.grade);
	await fireEvent.changeText(screen.getByLabelText(TITLE_LABEL), ANSWERS.title);
	await fireEvent.changeText(screen.getByLabelText(TOPIC_LABEL), ANSWERS.topic);
}

async function sendAnswers() {
	await answerEverything();
	await fireEvent.press(button(SUBMIT_LABEL));
}

describe("create lesson plan screen", () => {
	let api: FakeApi;

	function createRequests() {
		return api.requestsTo("POST", LESSON_PLANS_PATH);
	}

	function failCreationWith(response: FakeApiResponse) {
		api.on("POST", LESSON_PLANS_PATH, () => response);
	}

	beforeEach(async () => {
		api = installFakeApi();
		serveLessonPlans(api);
		api.on("POST", LESSON_PLANS_PATH, () => ({
			status: 202,
			body: CREATED_PLAN,
		}));
		api.on("GET", lessonPlanPath(CREATED_PLAN.id), () => ({
			status: 200,
			body: CREATED_PLAN,
		}));
		api.on("GET", "/auth/me/", () => ({ status: 200, body: TEACHER }));
		await saveTokenPair(TOKEN_PAIR);
	});

	afterEach(async () => {
		await cleanup();
		// Uma consulta ainda a caminho é encerrada antes de o cache ser limpo, senão ela deixa um
		// temporizador de descarte pendurado e o Jest não termina.
		await queryClient.cancelQueries();
		jest.restoreAllMocks();
		queryClient.clear();
		await act(async () => onlineManager.setOnline(true));
		await clearTokenPair();
		await AsyncStorage.clear();
	});

	describe("conversation", () => {
		it("greets the teacher by name and asks the questions of the design", async () => {
			await openConversation();

			expect(
				await screen.findByText(`Olá, ${TEACHER.name}! ${INVITATION}`),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Qual é a disciplina e para qual turma planejaremos?"),
			).toBeOnTheScreen();
			expect(
				screen.getByText(
					"Excelente! Qual é o tema central e como gostaria de titular a aula?",
				),
			).toBeOnTheScreen();
		});

		it("greets without a name when the user could not be loaded", async () => {
			api.on("GET", "/auth/me/", () =>
				errorResponse(403, "FORBIDDEN", "Sem permissão."),
			);
			await openConversation();

			expect(screen.getByText(`Olá! ${INVITATION}`)).toBeOnTheScreen();
		});

		it("has one answer card for each question, with the pencil", async () => {
			await openConversation();

			for (const label of [
				SUBJECT_LABEL,
				CLASS_LABEL,
				TITLE_LABEL,
				TOPIC_LABEL,
			]) {
				expect(screen.getByLabelText(label)).toBeOnTheScreen();
				expect(button(`Editar: ${label}`)).toBeOnTheScreen();
			}
			expect(screen.queryByRole("combobox")).toBeNull();
			expect(button(SUBMIT_LABEL)).toBeEnabled();
		});

		it("does not ask what the design does not: duration and notes", async () => {
			await openConversation();

			expect(screen.queryByLabelText(/duração|observaç/i)).toBeNull();
		});

		it("takes the class and year as free text, up to the limit of the API", async () => {
			await openConversation();

			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				"Turma B • 7º ano",
			);

			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				"Turma B • 7º ano",
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveProp("maxLength", 50);
		});
	});

	describe("validation", () => {
		it("asks for every answer that is missing and sends nothing", async () => {
			const { router } = await openConversation();

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(await screen.findByText("Informe a disciplina")).toBeOnTheScreen();
			expect(screen.getByText("Informe a turma e o ano")).toBeOnTheScreen();
			expect(screen.getByText("Informe o título da aula")).toBeOnTheScreen();
			expect(
				screen.getByText(
					"Informe o conceito ou objeto de conhecimento da aula",
				),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveProp(
				"accessibilityHint",
				"Informe a disciplina",
			);
			expect(createRequests()).toHaveLength(0);
			expect(router.getPathname()).toBe("/lesson-plans/new");
		});

		it("does not accept an answer made only of spaces", async () => {
			await openConversation();
			await answerEverything();
			await fireEvent.changeText(screen.getByLabelText(TITLE_LABEL), "   ");

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText("Informe o título da aula"),
			).toBeOnTheScreen();
			expect(screen.queryByText("Informe a disciplina")).toBeNull();
			expect(createRequests()).toHaveLength(0);
		});

		it("does not accept a class and year made only of spaces", async () => {
			await openConversation();
			await answerEverything();
			await fireEvent.changeText(screen.getByLabelText(CLASS_LABEL), "  ");

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByText("Informe a turma e o ano"),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveProp(
				"accessibilityHint",
				"Informe a turma e o ano",
			);
			expect(createRequests()).toHaveLength(0);
		});
	});

	describe("offline", () => {
		it("shows the notice that creating needs connection only while offline", async () => {
			await openConversation();
			expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();

			await act(async () => onlineManager.setOnline(false));

			expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		});

		it("disables Gerar Plano de Aula without connection, keeping the answers editable and what was typed", async () => {
			onlineManager.setOnline(false);
			await openConversation();

			await sendAnswers();

			expect(button(SUBMIT_LABEL)).toBeDisabled();
			expect(createRequests()).toHaveLength(0);
			expect(screen.queryByRole("header", { name: CREATED_TITLE })).toBeNull();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				ANSWERS.subject,
			);
			expect(screen.getByLabelText(TOPIC_LABEL)).toHaveDisplayValue(
				ANSWERS.topic,
			);
		});

		it("sends what was typed offline once the connection is back", async () => {
			onlineManager.setOnline(false);
			await openConversation();
			await answerEverything();

			await act(async () => onlineManager.setOnline(true));
			expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();
			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByRole("header", { name: CREATED_TITLE }),
			).toBeOnTheScreen();
			expect(createRequests()).toHaveLength(1);
		});
	});

	describe("sending", () => {
		it("disables the button and shows progress while the plan is being sent", async () => {
			const creationGate = deferred<FakeApiResponse>();
			api.on("POST", LESSON_PLANS_PATH, () => creationGate.promise);
			await openConversation();

			await sendAnswers();

			await waitFor(() => expect(button(SUBMIT_LABEL)).toBeDisabled());
			expect(button(SUBMIT_LABEL).props.accessibilityState).toMatchObject({
				busy: true,
			});
			expect(screen.queryByRole("header", { name: CREATED_TITLE })).toBeNull();

			await act(async () =>
				creationGate.resolve({ status: 202, body: CREATED_PLAN }),
			);
			expect(
				await screen.findByRole("header", { name: CREATED_TITLE }),
			).toBeOnTheScreen();
		});

		it("sends the four answers, trimmed, and nothing the design does not ask", async () => {
			await openConversation();
			await answerEverything();
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				`  ${ANSWERS.subject} `,
			);
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				` ${ANSWERS.grade}  `,
			);

			await fireEvent.press(button(SUBMIT_LABEL));
			await screen.findByRole("header", { name: CREATED_TITLE });

			expect(createRequests()).toHaveLength(1);
			expect(createRequests()[0].body).toEqual(ANSWERS);
		});

		it("updates the list of plans under the conversation with the new plan", async () => {
			await openConversation();
			const listRequestsBefore = api.requestsTo(
				"GET",
				lessonPlansPagePath(),
			).length;
			serveLessonPlans(api, [CREATED_PLAN, COLD_WAR]);

			await sendAnswers();
			await screen.findByRole("header", { name: CREATED_TITLE });

			await waitFor(() =>
				expect(api.requestsTo("GET", lessonPlansPagePath())).toHaveLength(
					listRequestsBefore + 1,
				),
			);
		});

		it("says that the plan is being created, with the texts of the design", async () => {
			const { router } = await openConversation();

			await sendAnswers();

			expect(
				await screen.findByRole("header", { name: CREATED_TITLE }),
			).toBeOnTheScreen();
			expect(screen.getByText(CREATED_MESSAGE)).toBeOnTheScreen();
			expect(button("Ok, Entendi.")).toBeOnTheScreen();
			expect(router.getPathname()).toBe("/lesson-plans/new");
		});

		it("follows the plan on its detail after Ok, Entendi., and goes back to the list from there", async () => {
			const { router } = await openConversation();
			await sendAnswers();
			await screen.findByRole("header", { name: CREATED_TITLE });

			await fireEvent.press(button("Ok, Entendi."));

			expect(router.getPathname()).toBe(`/lesson-plans/${CREATED_PLAN.id}`);
			expect(
				await screen.findByRole("header", { name: ANSWERS.title }),
			).toBeOnTheScreen();
			expect(
				screen.getByText(`${ANSWERS.subject} • ${ANSWERS.grade}`),
			).toBeOnTheScreen();
			expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});

		it("follows the plan too when the notice is closed by the back button", async () => {
			const { router } = await openConversation();
			await sendAnswers();
			const noticeTitle = await screen.findByRole("header", {
				name: CREATED_TITLE,
			});

			await fireEvent(modalAround(noticeTitle), "requestClose");

			expect(router.getPathname()).toBe(`/lesson-plans/${CREATED_PLAN.id}`);
		});
	});

	describe("errors of the API", () => {
		it("shows a VALIDATION error on its field and keeps what was typed", async () => {
			failCreationWith(
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					title: ["O título deve ter no máximo 120 caracteres."],
				}),
			);
			const { router } = await openConversation();

			await sendAnswers();

			expect(
				await screen.findByText("O título deve ter no máximo 120 caracteres."),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(TITLE_LABEL)).toHaveProp(
				"accessibilityHint",
				"O título deve ter no máximo 120 caracteres.",
			);
			expect(screen.getByDisplayValue(ANSWERS.title)).toBeOnTheScreen();
			expect(screen.getByDisplayValue(ANSWERS.topic)).toBeOnTheScreen();
			expect(screen.queryByRole("header", { name: CREATED_TITLE })).toBeNull();
			expect(button(SUBMIT_LABEL)).toBeEnabled();
			expect(router.getPathname()).toBe("/lesson-plans/new");
		});

		it("shows a VALIDATION error of the class and year on its field", async () => {
			failCreationWith(
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					grade: [
						"Certifique-se de que este campo não tenha mais de 50 caracteres.",
					],
				}),
			);
			await openConversation();

			await sendAnswers();

			expect(
				await screen.findByText(
					"Certifique-se de que este campo não tenha mais de 50 caracteres.",
				),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveProp(
				"accessibilityHint",
				"Certifique-se de que este campo não tenha mais de 50 caracteres.",
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				ANSWERS.grade,
			);
			// O único alerta é o do campo: o erro de `grade` não vai para o alerta do formulário.
			const alerts = screen.getAllByRole("alert");
			expect(alerts).toHaveLength(1);
			expect(alerts[0]).toHaveTextContent(
				"Certifique-se de que este campo não tenha mais de 50 caracteres.",
			);
			expect(screen.queryByText("Dados inválidos.")).toBeNull();
		});

		it("shows on the form a VALIDATION error of a field the screen does not have", async () => {
			failCreationWith(
				errorResponse(400, "VALIDATION", "Dados inválidos.", {
					duration_minutes: ["Informe a duração da aula."],
				}),
			);
			await openConversation();

			await sendAnswers();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Informe a duração da aula.",
			);
		});

		it("says that the daily limit was reached on RATE_LIMITED, without sending again", async () => {
			failCreationWith(
				errorResponse(
					429,
					"RATE_LIMITED",
					"Você atingiu o limite de gerações de hoje. Tente amanhã.",
				),
			);
			await openConversation();

			await sendAnswers();

			const alert = await screen.findByRole("alert");
			expect(alert).toHaveTextContent(
				"Você atingiu o limite de gerações de hoje. Tente amanhã.",
			);
			expect(alert).not.toHaveTextContent(/429|RATE_LIMITED/);
			// O envio nunca é repetido por conta própria.
			expect(createRequests()).toHaveLength(1);
		});

		it("says there is no connection when the plan cannot reach the API, keeping the answers", async () => {
			api.failNetwork("POST", LESSON_PLANS_PATH);
			await openConversation();

			await sendAnswers();

			const alert = await screen.findByRole("alert");
			expect(alert).toHaveTextContent(OFFLINE_MESSAGE);
			expect(alert).not.toHaveTextContent(/NETWORK_UNAVAILABLE/);
			expect(screen.getByDisplayValue(ANSWERS.title)).toBeOnTheScreen();
			expect(button(SUBMIT_LABEL)).toBeEnabled();
		});

		it("clears the alert when the answers are sent again and accepted", async () => {
			failCreationWith(
				errorResponse(
					500,
					"INTERNAL_ERROR",
					"Tivemos um problema ao criar o plano.",
				),
			);
			await openConversation();
			await sendAnswers();
			await screen.findByText("Tivemos um problema ao criar o plano.");
			api.on("POST", LESSON_PLANS_PATH, () => ({
				status: 202,
				body: CREATED_PLAN,
			}));

			await fireEvent.press(button(SUBMIT_LABEL));

			expect(
				await screen.findByRole("header", { name: CREATED_TITLE }),
			).toBeOnTheScreen();
			expect(
				screen.queryByText("Tivemos um problema ao criar o plano."),
			).toBeNull();
			expect(createRequests()).toHaveLength(2);
		});
	});

	describe("navigation", () => {
		it("goes back to the list of plans from the back arrow", async () => {
			const { router } = await openConversation();

			await fireEvent.press(button("Voltar"));

			expect(router.getPathname()).toBe("/lesson-plans");
		});
	});
});
