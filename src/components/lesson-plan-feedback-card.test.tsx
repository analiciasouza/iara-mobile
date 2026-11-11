import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";

import { ApiError, type ApiErrorDetails } from "@/api/client";
import type { LessonPlanFeedbackChoice } from "@/api/lesson-plans";
import {
	DAILY_LIMIT_MESSAGE,
	PLAN_CHANGED_MESSAGE,
	REGENERATION_LIMIT_MESSAGE,
} from "@/lib/lesson-plan-feedback";
import { deferred } from "@/test-support/fake-api";

import {
	FEEDBACK_QUESTION,
	LessonPlanFeedbackCard,
} from "./lesson-plan-feedback-card";

const INSTRUCTIONS_LABEL = "O que ajustar?, obrigatório";
const ADJUSTMENT = "Inclua uma atividade em grupo";
const REQUIRED_MESSAGE = "Descreva o que ajustar no plano";
const TOO_LONG_MESSAGE =
	"Use no máximo 1.000 caracteres para descrever o ajuste";

type CardProps = Partial<Parameters<typeof LessonPlanFeedbackCard>[0]>;

async function renderCard(props: CardProps = {}) {
	const onSubmit = jest.fn<Promise<void>, [LessonPlanFeedbackChoice]>(
		async () => {},
	);
	const onReload = jest.fn();

	await render(
		<LessonPlanFeedbackCard
			onSubmit={onSubmit}
			onReload={onReload}
			isReloading={false}
			{...props}
		/>,
	);

	return { onSubmit, onReload };
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function validationError(details: ApiErrorDetails) {
	return new ApiError({
		code: "VALIDATION",
		request: "POST /lesson-plans/{id}/feedback/",
		userMessage: "Dados inválidos.",
		details,
	});
}

async function openRefinement() {
	await fireEvent.press(button("Detalhar"));
	return screen.getByLabelText(INSTRUCTIONS_LABEL);
}

describe("LessonPlanFeedbackCard", () => {
	afterEach(() => {
		onlineManager.setOnline(true);
	});

	it("asks whether the plan serves, with Não, Sim and Detalhar and no text field yet", async () => {
		await renderCard();

		expect(
			screen.getByRole("header", { name: FEEDBACK_QUESTION }),
		).toBeOnTheScreen();
		for (const name of ["Não", "Sim", "Detalhar"]) {
			expect(button(name)).toBeEnabled();
		}
		expect(screen.queryByLabelText(INSTRUCTIONS_LABEL)).toBeNull();
		expect(screen.queryByRole("button", { name: "Enviar ajuste" })).toBeNull();
	});

	it("approves with Sim", async () => {
		const { onSubmit } = await renderCard();

		await fireEvent.press(button("Sim"));

		expect(onSubmit).toHaveBeenCalledTimes(1);
		expect(onSubmit).toHaveBeenCalledWith({ action: "APPROVE" });
	});

	it("asks for a new version with Não", async () => {
		const { onSubmit } = await renderCard();

		await fireEvent.press(button("Não"));

		expect(onSubmit).toHaveBeenCalledWith({ action: "REJECT" });
	});

	describe("Detalhar", () => {
		it("opens the field with the character counter, without sending anything", async () => {
			const { onSubmit } = await renderCard();

			const field = await openRefinement();

			expect(field).toBeOnTheScreen();
			expect(screen.getByText("0/1000")).toBeOnTheScreen();
			expect(screen.getByLabelText("0 de 1000 caracteres")).toBeOnTheScreen();
			expect(button("Enviar ajuste")).toBeEnabled();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("counts the characters typed", async () => {
			await renderCard();
			const field = await openRefinement();

			await fireEvent.changeText(field, ADJUSTMENT);

			expect(screen.getByText(`${ADJUSTMENT.length}/1000`)).toBeOnTheScreen();
		});

		it("sends the adjustment without the spaces around it", async () => {
			const { onSubmit } = await renderCard();
			const field = await openRefinement();

			await fireEvent.changeText(field, `  ${ADJUSTMENT}  `);
			await fireEvent.press(button("Enviar ajuste"));

			expect(onSubmit).toHaveBeenCalledWith({
				action: "REFINE",
				instructions: ADJUSTMENT,
			});
		});

		it("asks for the adjustment when the field is empty or only has spaces", async () => {
			const { onSubmit } = await renderCard();
			const field = await openRefinement();

			await fireEvent.press(button("Enviar ajuste"));
			expect(screen.getByText(REQUIRED_MESSAGE)).toBeOnTheScreen();

			await fireEvent.changeText(field, "   ");
			await fireEvent.press(button("Enviar ajuste"));

			expect(screen.getByText(REQUIRED_MESSAGE)).toBeOnTheScreen();
			expect(field.props.accessibilityHint).toBe(REQUIRED_MESSAGE);
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("refuses an adjustment longer than 1,000 characters", async () => {
			const { onSubmit } = await renderCard();
			const field = await openRefinement();

			await fireEvent.changeText(field, "a".repeat(1001));
			await fireEvent.press(button("Enviar ajuste"));

			expect(screen.getByText(TOO_LONG_MESSAGE)).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("limits the typing to 1,000 characters", async () => {
			await renderCard();

			const field = await openRefinement();

			expect(field.props.maxLength).toBe(1000);
		});

		it("accepts exactly 1,000 characters", async () => {
			const { onSubmit } = await renderCard();
			const field = await openRefinement();

			await fireEvent.changeText(field, "a".repeat(1000));
			await fireEvent.press(button("Enviar ajuste"));

			expect(onSubmit).toHaveBeenCalledTimes(1);
		});

		it("shows the error of the API on the field and keeps the text typed", async () => {
			const onSubmit = jest.fn(async () => {
				throw validationError({ instructions: ["Descreva o ajuste."] });
			});
			await renderCard({ onSubmit });
			const field = await openRefinement();

			await fireEvent.changeText(field, ADJUSTMENT);
			await fireEvent.press(button("Enviar ajuste"));

			expect(screen.getByText("Descreva o ajuste.")).toBeOnTheScreen();
			expect(field.props.value).toBe(ADJUSTMENT);
			expect(screen.queryByText("Dados inválidos.")).toBeNull();
			expect(button("Enviar ajuste")).toBeEnabled();
		});
	});

	describe("while an answer is on its way", () => {
		it("shows progress on the pressed button and accepts no other answer", async () => {
			const answer = deferred<void>();
			const onSubmit = jest.fn(() => answer.promise);
			await renderCard({ onSubmit });

			await fireEvent.press(button("Não"));

			expect(
				screen.getByRole("button", { name: "Não", busy: true }),
			).toBeDisabled();
			for (const name of ["Não", "Sim", "Detalhar"]) {
				expect(button(name)).toBeDisabled();
			}
			await fireEvent.press(button("Sim"));
			expect(onSubmit).toHaveBeenCalledTimes(1);

			await act(async () => answer.resolve());

			expect(button("Sim")).toBeEnabled();
		});

		it("sends only once when two buttons are pressed before the screen is redrawn", async () => {
			const answer = deferred<void>();
			const onSubmit = jest.fn(() => answer.promise);
			await renderCard({ onSubmit });

			// Os dois toques dentro do mesmo `act`: a tela só é redesenhada depois dos dois, como num
			// toque duplo que chega antes de o botão aparecer desabilitado.
			await act(async () => {
				void fireEvent.press(button("Sim"));
				void fireEvent.press(button("Não"));
			});

			expect(onSubmit).toHaveBeenCalledTimes(1);
			expect(onSubmit).toHaveBeenCalledWith({ action: "APPROVE" });
			await act(async () => answer.resolve());
		});

		it("shows progress on Enviar ajuste and blocks a second adjustment", async () => {
			const answer = deferred<void>();
			const onSubmit = jest.fn(() => answer.promise);
			await renderCard({ onSubmit });
			const field = await openRefinement();
			await fireEvent.changeText(field, ADJUSTMENT);

			await fireEvent.press(button("Enviar ajuste"));

			expect(
				screen.getByRole("button", { name: "Enviar ajuste", busy: true }),
			).toBeDisabled();
			expect(button("Detalhar")).toBeDisabled();
			await fireEvent.press(button("Enviar ajuste"));
			expect(onSubmit).toHaveBeenCalledTimes(1);

			await act(async () => answer.resolve());
		});
	});

	describe("refused answer", () => {
		it("offers approving or creating another plan when the plan reached its limit of versions", async () => {
			const onSubmit = jest.fn(async () => {
				throw validationError({ action: ["Limite atingido."] });
			});
			await renderCard({ onSubmit });

			await fireEvent.press(button("Não"));

			expect(screen.getByRole("alert")).toHaveTextContent(
				REGENERATION_LIMIT_MESSAGE,
			);
			expect(button("Sim")).toBeEnabled();
			expect(screen.queryByRole("button", { name: "Recarregar" })).toBeNull();
		});

		it("explains the daily quota", async () => {
			const onSubmit = jest.fn(async () => {
				throw new ApiError({
					code: "RATE_LIMITED",
					request: "POST /lesson-plans/{id}/feedback/",
					userMessage: "Muitas requisições. Tente novamente mais tarde.",
				});
			});
			await renderCard({ onSubmit });

			await fireEvent.press(button("Não"));

			expect(screen.getByRole("alert")).toHaveTextContent(DAILY_LIMIT_MESSAGE);
		});

		it("offers reloading when the plan changed, and clears the message when reloading", async () => {
			const onSubmit = jest.fn(async () => {
				throw validationError({ status: ["Versão antiga."] });
			});
			const { onReload } = await renderCard({ onSubmit });

			await fireEvent.press(button("Sim"));

			expect(screen.getByRole("alert")).toHaveTextContent(PLAN_CHANGED_MESSAGE);
			await fireEvent.press(button("Recarregar"));

			expect(onReload).toHaveBeenCalledTimes(1);
			expect(screen.queryByText(PLAN_CHANGED_MESSAGE)).toBeNull();
		});

		it("shows progress on Recarregar while the plan is reloading", async () => {
			const onSubmit = jest.fn(async () => {
				throw validationError({ status: ["Versão antiga."] });
			});
			await renderCard({ onSubmit, isReloading: true });

			await fireEvent.press(button("Sim"));

			expect(
				screen.getByRole("button", { name: "Recarregar", busy: true }),
			).toBeDisabled();
		});

		it("clears the previous message when answering again", async () => {
			const onSubmit = jest
				.fn<Promise<void>, [LessonPlanFeedbackChoice]>()
				.mockRejectedValueOnce(validationError({ action: ["Limite."] }))
				.mockResolvedValueOnce(undefined);
			await renderCard({ onSubmit });

			await fireEvent.press(button("Não"));
			expect(screen.getByRole("alert")).toBeOnTheScreen();
			await fireEvent.press(button("Sim"));

			expect(screen.queryByRole("alert")).toBeNull();
		});
	});

	describe("without connection", () => {
		it("keeps every answer disabled and sends nothing", async () => {
			onlineManager.setOnline(false);
			const { onSubmit } = await renderCard();

			for (const name of ["Não", "Sim", "Detalhar"]) {
				expect(button(name)).toBeDisabled();
			}
			await fireEvent.press(button("Sim"));

			expect(onSubmit).not.toHaveBeenCalled();
		});
	});
});
