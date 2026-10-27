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

/** Chip de status do plano de aula. O status está sempre no texto, nunca só na cor. */
export function PlanStatusBadge({
	status,
	progressPercent = null,
}: PlanStatusBadgeProps) {
	const statusLabel = PLAN_STATUS_LABEL[status];
	const label =
		progressPercent === null
			? statusLabel
			: `${statusLabel} ${progressPercent}%`;

	return (
		<Chip variant="status" tone={PLAN_STATUS_TONE[status]} label={label} />
	);
}
