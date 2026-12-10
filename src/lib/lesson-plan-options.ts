import type { LessonPlan } from "@/api/lesson-plans";

export type LessonPlanOption = {
	label: string;
	value: string;
};

/** Planos de aula como opções de uma lista de escolha, na ordem em que a API os devolve. */
export function lessonPlanOptions(
	plans: readonly LessonPlan[],
): LessonPlanOption[] {
	return plans.map((plan) => ({ label: plan.title, value: plan.id }));
}

/**
 * Título do plano vinculado a uma aula, lido dos planos já carregados. `null` sem vínculo ou
 * quando o plano não está na lista (foi excluído, por exemplo).
 */
export function lessonPlanTitle(
	plans: readonly LessonPlan[],
	planId: string | null,
): string | null {
	return plans.find((plan) => plan.id === planId)?.title ?? null;
}
