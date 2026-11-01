import { onlineManager } from "@tanstack/react-query";
import {
	act,
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";

import { ApiError, type ApiErrorCode } from "@/api/client";
import { deferred } from "@/test-support/fake-api";

import { LessonPlanRefinementForm } from "./lesson-plan-refinement-form";

const FIELD_LABEL = "O que você quer mudar?, obrigatório";
const SUBMIT_LABEL = "Pedir refinamento";
const INSTRUCTIONS = "Inclua uma atividade em grupo.";

function apiError(
	code: ApiErrorCode,
	userMessage: string,
	details?: Record<string, string[]>,
) {
	return new ApiError({
		code,
		request: "POST /lesson-plans/{id}/refine/",
		userMessage,
		details,
	});
}

async function typeInstructions(text: string) {
	await fireEvent.changeText(screen.getByLabelText(FIELD_LABEL), text);
}

async function pressSubmit() {
	await fireEvent.press(screen.getByRole("button", { name: SUBMIT_LABEL }));
}

describe("LessonPlanRefinementForm", () => {
	afterEach(async () => {
		await cleanup();
		onlineManager.setOnline(true);
	});

	it("sends the trimmed request", async () => {
		const onSubmit = jest.fn().mockResolvedValue(undefined);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions(`  ${INSTRUCTIONS}  `);
		await pressSubmit();

		await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(INSTRUCTIONS));
	});

	it("clears the field after the request is accepted", async () => {
		await render(
			<LessonPlanRefinementForm
				onSubmit={jest.fn().mockResolvedValue(undefined)}
			/>,
		);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();

		await waitFor(() =>
			expect(screen.getByLabelText(FIELD_LABEL)).toHaveProp("value", ""),
		);
	});

	it.each(["", "   "])(
		"requires the request, without calling the API, for %j",
		async (text) => {
			const onSubmit = jest.fn();
			await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

			await typeInstructions(text);
			await pressSubmit();

			expect(
				await screen.findByText("Informe o que você quer mudar no plano"),
			).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		},
	);

	it("accepts a request of exactly 1000 characters", async () => {
		const onSubmit = jest.fn().mockResolvedValue(undefined);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions("a".repeat(1000));
		await pressSubmit();

		await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
	});

	it("refuses a request over 1000 characters, keeping the text", async () => {
		const onSubmit = jest.fn();
		const longText = "a".repeat(1001);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions(longText);
		await pressSubmit();

		expect(
			await screen.findByText("O pedido pode ter até 1.000 caracteres"),
		).toBeOnTheScreen();
		expect(screen.getByLabelText(FIELD_LABEL)).toHaveProp("value", longText);
		expect(onSubmit).not.toHaveBeenCalled();
	});

	it("takes a validation error of the API to the field, keeping the text", async () => {
		const message = "Pedido inválido.";
		await render(
			<LessonPlanRefinementForm
				onSubmit={jest.fn().mockRejectedValue(
					apiError("VALIDATION", "Dados inválidos.", {
						instructions: [message],
					}),
				)}
			/>,
		);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();

		expect(await screen.findByText(message)).toBeOnTheScreen();
		expect(screen.getByLabelText(FIELD_LABEL)).toHaveProp(
			"value",
			INSTRUCTIONS,
		);
	});

	it("shows an error on the status of the plan in the form alert, which has no field", async () => {
		const message = "O plano precisa estar concluído.";
		await render(
			<LessonPlanRefinementForm
				onSubmit={jest
					.fn()
					.mockRejectedValue(
						apiError("VALIDATION", "Dados inválidos.", { status: [message] }),
					)}
			/>,
		);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();

		expect(await screen.findByRole("alert")).toHaveTextContent(message);
	});

	it("shows the daily limit message and keeps the text", async () => {
		await render(
			<LessonPlanRefinementForm
				onSubmit={jest
					.fn()
					.mockRejectedValue(
						new ApiError({ code: "RATE_LIMITED", request: "POST" }),
					)}
			/>,
		);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();

		expect(await screen.findByRole("alert")).toHaveTextContent(
			"Você atingiu o limite de gerações de hoje",
		);
		expect(screen.getByLabelText(FIELD_LABEL)).toHaveProp(
			"value",
			INSTRUCTIONS,
		);
	});

	it("clears the previous error when sending again", async () => {
		const onSubmit = jest
			.fn()
			.mockRejectedValueOnce(apiError("INTERNAL_ERROR", "Falhou."))
			.mockResolvedValueOnce(undefined);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();
		expect(await screen.findByRole("alert")).toHaveTextContent("Falhou.");

		await pressSubmit();

		await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
	});

	it("disables the button and shows progress while sending", async () => {
		const sending = deferred<void>();
		const onSubmit = jest.fn(() => sending.promise);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions(INSTRUCTIONS);
		await pressSubmit();

		const button = await screen.findByRole("button", {
			name: SUBMIT_LABEL,
			busy: true,
		});
		expect(button).toBeDisabled();
		await fireEvent.press(button);
		expect(onSubmit).toHaveBeenCalledTimes(1);

		await act(async () => sending.resolve());
	});

	it("disables sending without connection, keeping the field editable", async () => {
		const onSubmit = jest.fn();
		onlineManager.setOnline(false);
		await render(<LessonPlanRefinementForm onSubmit={onSubmit} />);

		await typeInstructions(INSTRUCTIONS);
		const button = screen.getByRole("button", { name: SUBMIT_LABEL });
		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(screen.getByLabelText(FIELD_LABEL)).toHaveProp(
			"value",
			INSTRUCTIONS,
		);
		expect(onSubmit).not.toHaveBeenCalled();
	});
});
