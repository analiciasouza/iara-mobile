import { ApiError, type ApiErrorCode } from "@/api/client";
import {
	BRAZIL_EMPIRE,
	COLD_WAR,
	COLD_WAR_AWAITING_FEEDBACK,
	ETHICS,
	VARGAS_ERA,
} from "@/test-support/lesson-plan-fixtures";

import { OFFLINE_MESSAGE } from "./api-error-message";
import {
	DAILY_LIMIT_MESSAGE,
	generationAwaitingFeedback,
	lessonPlanFeedbackFailure,
	PLAN_CHANGED_MESSAGE,
	REGENERATION_LIMIT_MESSAGE,
} from "./lesson-plan-feedback";

const AWAITING_GENERATION = COLD_WAR_AWAITING_FEEDBACK.current_generation;
const SERVER_MESSAGE = "Dados inválidos.";

function apiError(
	code: ApiErrorCode,
	details?: Record<string, string[]>,
	userMessage = SERVER_MESSAGE,
) {
	return new ApiError({
		code,
		request: "POST /lesson-plans/{id}/feedback/",
		userMessage,
		details,
	});
}

describe("generationAwaitingFeedback", () => {
	it("gives the current version of a completed plan that has no answer yet", () => {
		expect(generationAwaitingFeedback(COLD_WAR_AWAITING_FEEDBACK)).toBe(
			AWAITING_GENERATION?.id,
		);
	});

	it("gives nothing for an approved plan", () => {
		expect(generationAwaitingFeedback(COLD_WAR)).toBeNull();
	});

	it.each([
		["pending", BRAZIL_EMPIRE],
		["processing", ETHICS],
		["failed", VARGAS_ERA],
	])("gives nothing for a %s plan", (_status, plan) => {
		expect(
			generationAwaitingFeedback({
				...plan,
				current_generation: AWAITING_GENERATION,
			}),
		).toBeNull();
	});

	it("gives nothing when the current version already has an answer", () => {
		expect(
			generationAwaitingFeedback({
				...COLD_WAR_AWAITING_FEEDBACK,
				current_generation: COLD_WAR.current_generation,
			}),
		).toBeNull();
	});

	it("gives nothing for a completed plan without a current version", () => {
		expect(
			generationAwaitingFeedback({
				...COLD_WAR_AWAITING_FEEDBACK,
				current_generation: null,
			}),
		).toBeNull();
	});
});

describe("lessonPlanFeedbackFailure", () => {
	it("explains the daily quota, with the way out", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("RATE_LIMITED", undefined, "Muitas requisições."),
			),
		).toEqual({
			instructionsError: null,
			message: DAILY_LIMIT_MESSAGE,
			needsReload: false,
		});
	});

	it("explains the limit of new versions of the plan, with the way out", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("VALIDATION", { action: ["Limite atingido."] }),
			),
		).toEqual({
			instructionsError: null,
			message: REGENERATION_LIMIT_MESSAGE,
			needsReload: false,
		});
	});

	it("asks to reload when the version on the screen is no longer the current one", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("VALIDATION", {
					status: ["Só a versão mais recente do plano pode receber feedback."],
				}),
			),
		).toEqual({
			instructionsError: null,
			message: PLAN_CHANGED_MESSAGE,
			needsReload: true,
		});
	});

	it("puts the refused adjustment text on its field, without a card message", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("VALIDATION", { instructions: ["Descreva o ajuste."] }),
			),
		).toEqual({
			instructionsError: "Descreva o ajuste.",
			message: null,
			needsReload: false,
		});
	});

	it("keeps the message of a field the card does not have", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("VALIDATION", { generation: ["Versão inválida."] }),
			),
		).toEqual({
			instructionsError: null,
			message: "Versão inválida.",
			needsReload: false,
		});
	});

	it("does not read action or status details of an error that is not VALIDATION", () => {
		expect(
			lessonPlanFeedbackFailure(
				apiError("INTERNAL_ERROR", { status: ["x"] }, "Erro no servidor."),
			),
		).toEqual({
			instructionsError: null,
			message: "Erro no servidor.",
			needsReload: false,
		});
	});

	it("says there is no connection when the API cannot be reached", () => {
		expect(
			lessonPlanFeedbackFailure(
				new ApiError({ code: "NETWORK_UNAVAILABLE", request: "POST" }),
			).message,
		).toBe(OFFLINE_MESSAGE);
	});

	it("falls back to a generic message for an error that did not come from the API", () => {
		expect(lessonPlanFeedbackFailure(new Error("boom")).message).toMatch(
			/Algo deu errado/,
		);
	});
});
