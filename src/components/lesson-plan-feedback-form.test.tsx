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
import type { LessonPlanFeedback } from "@/api/lesson-plans";
import { deferred } from "@/test-support/fake-api";
import { POSITIVE_FEEDBACK } from "@/test-support/lesson-plan-fixtures";

import { LessonPlanFeedbackForm } from "./lesson-plan-feedback-form";

const COMMENT_LABEL = "Comentário, opcional";
const SUBMIT_LABEL = "Salvar avaliação";
const SAVED_MESSAGE = "Avaliação salva.";

type FormProps = Partial<Parameters<typeof LessonPlanFeedbackForm>[0]>;

function apiError(
	code: ApiErrorCode,
	userMessage: string,
	details?: Record<string, string[]>,
) {
	return new ApiError({
		code,
		request: "PUT /lesson-plans/{id}/feedback/",
		userMessage,
		details,
	});
}

function formElement(props: FormProps = {}) {
	return (
		<LessonPlanFeedbackForm
			feedback={null}
			onSubmit={jest.fn().mockResolvedValue(POSITIVE_FEEDBACK)}
			{...props}
		/>
	);
}

function ratingOption(name: string) {
	return screen.getByRole("radio", { name });
}

async function pressRating(name: string) {
	await fireEvent.press(ratingOption(name));
}

async function typeComment(text: string) {
	await fireEvent.changeText(screen.getByLabelText(COMMENT_LABEL), text);
}

async function pressSubmit() {
	await fireEvent.press(screen.getByRole("button", { name: SUBMIT_LABEL }));
}

describe("LessonPlanFeedbackForm", () => {
	afterEach(async () => {
		await cleanup();
		onlineManager.setOnline(true);
	});

	describe("without a rating", () => {
		it("opens empty, with no option selected and no current rating", async () => {
			await render(formElement());

			expect(
				screen.getByRole("radio", { name: "Bom", checked: false }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("radio", { name: "Ruim", checked: false }),
			).toBeOnTheScreen();
			expect(screen.queryByText(/Avaliação atual/)).toBeNull();
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp("value", "");
		});

		it("treats a plan from an old cache, without the field, as not rated", async () => {
			await render(formElement({ feedback: undefined }));

			expect(
				screen.getByRole("radio", { name: "Bom", checked: false }),
			).toBeOnTheScreen();
			expect(screen.queryByText(/Avaliação atual/)).toBeNull();
		});

		it("asks for the rating, without calling the API", async () => {
			const onSubmit = jest.fn();
			await render(formElement({ onSubmit }));

			await typeComment("Só um comentário");
			await pressSubmit();

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Escolha Bom ou Ruim",
			);
			expect(onSubmit).not.toHaveBeenCalled();
		});
	});

	describe("rating options", () => {
		it("exposes the choice to the screen reader", async () => {
			await render(formElement());

			await pressRating("Ruim");

			expect(
				screen.getByRole("radio", { name: "Ruim", checked: true }),
			).toBeOnTheScreen();
			expect(
				screen.getByRole("radio", { name: "Bom", checked: false }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText("Como foi este plano?")).toBeOnTheScreen();
		});

		it("gives each option a 44pt touch area", async () => {
			await render(formElement());

			for (const name of ["Bom", "Ruim"]) {
				expect(String(ratingOption(name).props.className).split(" ")).toContain(
					"min-h-touch",
				);
			}
		});
	});

	describe("with a rating", () => {
		it("opens with the current rating and comment", async () => {
			await render(formElement({ feedback: POSITIVE_FEEDBACK }));

			expect(screen.getByText("Avaliação atual: Bom")).toBeOnTheScreen();
			expect(
				screen.getByRole("radio", { name: "Bom", checked: true }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				POSITIVE_FEEDBACK.comment,
			);
		});

		it("sends the current comment again when only the rating changes", async () => {
			const onSubmit = jest.fn().mockResolvedValue({
				...POSITIVE_FEEDBACK,
				rating: "NEGATIVE",
			});
			await render(formElement({ feedback: POSITIVE_FEEDBACK, onSubmit }));

			await pressRating("Ruim");
			await pressSubmit();

			await waitFor(() =>
				expect(onSubmit).toHaveBeenCalledWith({
					rating: "NEGATIVE",
					comment: POSITIVE_FEEDBACK.comment,
				}),
			);
		});

		it("sends an empty comment when the person clears it", async () => {
			const onSubmit = jest
				.fn()
				.mockResolvedValue({ ...POSITIVE_FEEDBACK, comment: "" });
			await render(formElement({ feedback: POSITIVE_FEEDBACK, onSubmit }));

			await typeComment("   ");
			await pressSubmit();

			await waitFor(() =>
				expect(onSubmit).toHaveBeenCalledWith({
					rating: "POSITIVE",
					comment: "",
				}),
			);
		});

		it("follows the rating that arrives from the server after opening from the cache", async () => {
			const view = await render(formElement({ feedback: undefined }));

			await view.rerender(formElement({ feedback: POSITIVE_FEEDBACK }));

			await waitFor(() =>
				expect(
					screen.getByRole("radio", { name: "Bom", checked: true }),
				).toBeOnTheScreen(),
			);
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				POSITIVE_FEEDBACK.comment,
			);
		});

		it("keeps what the person typed when the server data changes", async () => {
			const view = await render(formElement({ feedback: null }));

			await typeComment("Texto em andamento");
			await view.rerender(formElement({ feedback: POSITIVE_FEEDBACK }));

			await waitFor(() =>
				expect(
					screen.getByRole("radio", { name: "Bom", checked: true }),
				).toBeOnTheScreen(),
			);
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				"Texto em andamento",
			);
		});
	});

	describe("sending", () => {
		it("sends the rating with the trimmed comment", async () => {
			const onSubmit = jest.fn().mockResolvedValue(POSITIVE_FEEDBACK);
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await typeComment("  Os alunos gostaram.  ");
			await pressSubmit();

			await waitFor(() =>
				expect(onSubmit).toHaveBeenCalledWith({
					rating: "POSITIVE",
					comment: "Os alunos gostaram.",
				}),
			);
		});

		it("confirms the save and shows the saved text", async () => {
			const saved: LessonPlanFeedback = {
				...POSITIVE_FEEDBACK,
				comment: "Gravado",
			};
			await render(
				formElement({ onSubmit: jest.fn().mockResolvedValue(saved) }),
			);

			await pressRating("Bom");
			await typeComment(" Gravado ");
			await pressSubmit();

			expect(await screen.findByText(SAVED_MESSAGE)).toBeOnTheScreen();
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				"Gravado",
			);
		});

		it("removes the confirmation as soon as something changes", async () => {
			await render(formElement());

			await pressRating("Bom");
			await pressSubmit();
			await screen.findByText(SAVED_MESSAGE);

			await pressRating("Ruim");

			await waitFor(() => expect(screen.queryByText(SAVED_MESSAGE)).toBeNull());
		});

		it("can be sent again after a save, with what changed", async () => {
			const onSubmit = jest.fn().mockResolvedValue(POSITIVE_FEEDBACK);
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await typeComment("Primeiro");
			await pressSubmit();
			await screen.findByText(SAVED_MESSAGE);
			await pressRating("Ruim");
			await pressSubmit();

			await waitFor(() =>
				expect(onSubmit).toHaveBeenLastCalledWith({
					rating: "NEGATIVE",
					comment: POSITIVE_FEEDBACK.comment,
				}),
			);
		});

		it("accepts a comment of exactly 1000 characters", async () => {
			const onSubmit = jest.fn().mockResolvedValue(POSITIVE_FEEDBACK);
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await typeComment("a".repeat(1000));
			await pressSubmit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
		});

		it("refuses a comment over 1000 characters", async () => {
			const onSubmit = jest.fn();
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await typeComment("a".repeat(1001));
			await pressSubmit();

			expect(
				await screen.findByText("O comentário pode ter até 1.000 caracteres"),
			).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("disables the button and shows progress while sending", async () => {
			const sending = deferred<LessonPlanFeedback>();
			const onSubmit = jest.fn(() => sending.promise);
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await pressSubmit();

			const button = await screen.findByRole("button", {
				name: SUBMIT_LABEL,
				busy: true,
			});
			expect(button).toBeDisabled();
			await fireEvent.press(button);
			expect(onSubmit).toHaveBeenCalledTimes(1);

			await act(async () => sending.resolve(POSITIVE_FEEDBACK));
		});

		it("disables sending without connection, keeping the form editable", async () => {
			const onSubmit = jest.fn();
			onlineManager.setOnline(false);
			await render(formElement({ onSubmit }));

			await pressRating("Bom");
			await typeComment("Escrito sem rede");
			const button = screen.getByRole("button", { name: SUBMIT_LABEL });
			await fireEvent.press(button);

			expect(button).toBeDisabled();
			expect(
				screen.getByRole("radio", { name: "Bom", checked: true }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				"Escrito sem rede",
			);
			expect(onSubmit).not.toHaveBeenCalled();
		});
	});

	describe("errors of the API", () => {
		async function sendRefused(error: ApiError) {
			await render(
				formElement({ onSubmit: jest.fn().mockRejectedValue(error) }),
			);
			await pressRating("Bom");
			await typeComment("Meu comentário");
			await pressSubmit();
		}

		it("takes a validation error to the comment field, keeping the form", async () => {
			const message = "Comentário inválido.";
			await sendRefused(
				apiError("VALIDATION", "Dados inválidos.", { comment: [message] }),
			);

			expect(await screen.findByText(message)).toBeOnTheScreen();
			expect(screen.getByLabelText(COMMENT_LABEL)).toHaveProp(
				"value",
				"Meu comentário",
			);
			expect(
				screen.getByRole("radio", { name: "Bom", checked: true }),
			).toBeOnTheScreen();
		});

		it("takes a validation error to the rating", async () => {
			const message = "Nota inválida.";
			await sendRefused(
				apiError("VALIDATION", "Dados inválidos.", { rating: [message] }),
			);

			expect(await screen.findByRole("alert")).toHaveTextContent(message);
		});

		it("shows an error on the status of the plan in the form alert, which has no field", async () => {
			const message = "O plano precisa estar concluído.";
			await sendRefused(
				apiError("VALIDATION", "Dados inválidos.", { status: [message] }),
			);

			expect(await screen.findByRole("alert")).toHaveTextContent(message);
			expect(screen.queryByText(SAVED_MESSAGE)).toBeNull();
		});

		it("shows a general error in the form alert", async () => {
			await sendRefused(apiError("INTERNAL_ERROR", "Falhou agora."));

			expect(await screen.findByRole("alert")).toHaveTextContent(
				"Falhou agora.",
			);
		});
	});
});
