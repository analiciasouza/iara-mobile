import type { LessonPlanStatus } from "@/api/lesson-plans";
import { Chip, type ChipTone } from "@/components/ui/chip";

type PlanStatusBadgeProps = {
	status: LessonPlanStatus;
	// Percentual ao lado do rótulo ("Concluído 100%"). A API não o informa: a tela o recebe de
	// `src/lib/lesson-plan-progress.ts`. Sem ele, o chip mostra só o rótulo.
	progressPercent?: number | null;
};

export const PLAN_STATUS_LABEL: Record<LessonPlanStatus, string> = {
	PENDING: "Em Andamento",
	PROCESSING: "Em Andamento",
	COMPLETED: "Concluído",
	FAILED: "Erro ao Processar",
};

const PLAN_STATUS_TONE: Record<LessonPlanStatus, ChipTone> = {
	PENDING: "warning",
	PROCESSING: "warning",
	COMPLETED: "success",
	FAILED: "error",
};

/** Texto do chip de status ("Concluído 100%"), também usado no nome lido do card do plano. */
export function planStatusText(
	status: LessonPlanStatus,
	progressPercent: number | null = null,
): string {
	const statusLabel = PLAN_STATUS_LABEL[status];
	return progressPercent === null
		? statusLabel
		: `${statusLabel} ${progressPercent}%`;
}

/** Chip de status do plano de aula. O status está sempre no texto, nunca só na cor. */
export function PlanStatusBadge({
	status,
	progressPercent = null,
}: PlanStatusBadgeProps) {
	return (
		<Chip
			variant="status"
			tone={PLAN_STATUS_TONE[status]}
			label={planStatusText(status, progressPercent)}
		/>
	);
}
