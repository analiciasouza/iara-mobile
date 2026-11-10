import { ApiError } from "@/api/client";
import type { LessonPlan, LessonPlanGeneration } from "@/api/lesson-plans";

import { formApiErrors } from "./form-api-errors";

export const INSTRUCTIONS_MAX_LENGTH = 1000;

export const REGENERATION_LIMIT_MESSAGE =
	"Este plano já foi gerado de novo o máximo de vezes permitido. Toque em Sim para aprovar esta versão ou crie um novo plano.";
export const DAILY_LIMIT_MESSAGE =
	"Você atingiu o limite de gerações de hoje. Ainda dá para aprovar esta versão com Sim.";
export const PLAN_CHANGED_MESSAGE =
	"Este plano mudou desde que você abriu a tela. Recarregue para ver a versão mais recente.";

// Só o que a decisão lê do plano. `feedback` é aceito como texto qualquer porque o backend devolve
// `""` enquanto a versão não tem resposta, e o schema gerado só declara as três ações (o campo é só
// de leitura, e o gerador não publica a opção vazia).
type FeedbackStateOfPlan = Pick<
	LessonPlan,
	"status" | "approved_generation"
> & {
	current_generation:
		| (Pick<LessonPlanGeneration, "id"> & { feedback: string })
		| null;
};

/**
 * `id` da versão que espera Sim, Não ou Detalhar, ou `null` quando não há o que responder: plano
 * ainda em geração, com falha, já aprovado, ou versão que já recebeu resposta. Sem versão atual
 * (`current_generation` nulo), também não: a resposta precisa dizer a qual versão se refere.
 */
export function generationAwaitingFeedback({
	status,
	approved_generation,
	current_generation,
}: FeedbackStateOfPlan): string | null {
	if (status !== "COMPLETED" || approved_generation !== null) {
		return null;
	}
	if (!current_generation || current_generation.feedback) {
		return null;
	}
	return current_generation.id;
}

export type LessonPlanFeedbackFailure = {
	/** Erro do campo "O que ajustar?"; `null` quando o backend não apontou o texto. */
	instructionsError: string | null;
	/** Mensagem para o alerta do cartão; `null` quando todo o erro coube no campo. */
	message: string | null;
	/** A versão na tela ficou para trás: o cartão oferece recarregar o plano. */
	needsReload: boolean;
};

const INSTRUCTIONS_FIELD = ["instructions"] as const;

function cardMessage(
	message: string,
	needsReload = false,
): LessonPlanFeedbackFailure {
	return { instructionsError: null, message, needsReload };
}

function validationDetail(error: ApiError, field: string): boolean {
	return error.code === "VALIDATION" && field in error.details;
}

/**
 * Traduz a recusa do feedback em texto de tela. Os três casos próprios do feedback têm texto do
 * app, que diz a saída: o limite de versões do plano (`details.action`), a cota diária (`429`) e a
 * versão que mudou (`details.status`). O texto do ajuste recusado vai para o campo; o resto segue
 * a tradução comum de `formApiErrors`.
 */
export function lessonPlanFeedbackFailure(
	error: unknown,
): LessonPlanFeedbackFailure {
	if (error instanceof ApiError) {
		if (error.code === "RATE_LIMITED") {
			return cardMessage(DAILY_LIMIT_MESSAGE);
		}
		if (validationDetail(error, "action")) {
			return cardMessage(REGENERATION_LIMIT_MESSAGE);
		}
		if (validationDetail(error, "status")) {
			return cardMessage(PLAN_CHANGED_MESSAGE, true);
		}
	}

	const { fieldErrors, formMessage } = formApiErrors(error, INSTRUCTIONS_FIELD);
	return {
		instructionsError: fieldErrors.instructions ?? null,
		message: formMessage,
		needsReload: false,
	};
}
