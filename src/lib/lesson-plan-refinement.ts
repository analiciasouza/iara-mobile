import type { LessonPlan } from "@/api/lesson-plans";

export const REFINED_VERSION_LABEL = "Versão refinada";

/**
 * O sinal de versão refinada é o pedido, e não `refined_from`, que fica `null` quando o plano de
 * origem é apagado. Plano de cache persistido antes da Fase 12 não tem o campo: conta como original.
 */
export function isRefinedLessonPlan(
	plan: Pick<LessonPlan, "refinement_instructions">,
): boolean {
	return Boolean(plan.refinement_instructions);
}

/**
 * Versão refinada que perdeu a origem antes de ser gerada não tem de onde partir: nova tentativa
 * nunca resolve. Com a origem, ou fora de refinamento, a falha pode ser tentada de novo.
 */
export function canRetryLessonPlan(
	plan: Pick<LessonPlan, "refinement_instructions" | "refined_from">,
): boolean {
	return !isRefinedLessonPlan(plan) || plan.refined_from !== null;
}
