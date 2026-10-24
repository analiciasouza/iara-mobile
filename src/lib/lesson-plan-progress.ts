import type { LessonPlanStatus } from "@/api/lesson-plans";

const COMPLETED_PERCENT = 100;
const IN_PROGRESS_PERCENT = 40;

/**
 * Percentual do chip de status ("Concluído 100%", "Em Andamento 40%"). A API não informa o
 * progresso da geração, porque o modelo não o reporta: por decisão da usuária, o valor é fixo
 * por status. `null` no plano que falhou, que o design mostra sem percentual.
 */
export function lessonPlanProgressPercent(
	status: LessonPlanStatus,
): number | null {
	if (status === "COMPLETED") {
		return COMPLETED_PERCENT;
	}
	return status === "FAILED" ? null : IN_PROGRESS_PERCENT;
}
