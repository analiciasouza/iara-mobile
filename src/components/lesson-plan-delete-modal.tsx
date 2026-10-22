import Trash from "lucide-react-native/icons/trash";

import type { LessonPlan } from "@/api/lesson-plans";
import { ConfirmModal } from "@/components/ui/confirm-modal";

type LessonPlanDeleteModalProps = {
	plan: Pick<LessonPlan, "title">;
	isDeleting: boolean;
	// Excluir grava no servidor: sem conexão, a ação fica desabilitada.
	canDelete: boolean;
	onConfirm: () => void;
	onCancel: () => void;
};

export const DELETE_CONFIRMATION_TITLE = "Excluir este plano de aula?";

/** Confirmação de exclusão de um plano de aula, com "Cancelar" e "Excluir". */
export function LessonPlanDeleteModal({
	plan,
	isDeleting,
	canDelete,
	onConfirm,
	onCancel,
}: LessonPlanDeleteModalProps) {
	return (
		<ConfirmModal
			visible
			title={DELETE_CONFIRMATION_TITLE}
			message={`O plano “${plan.title}” será excluído. Esta ação não pode ser desfeita.`}
			icon={Trash}
			iconColor="destructive"
			primaryAction={{
				label: "Excluir",
				variant: "destructive",
				loading: isDeleting,
				// A conexão pode cair com a confirmação já aberta.
				disabled: !canDelete,
				onPress: onConfirm,
			}}
			secondaryAction={{ label: "Cancelar", onPress: onCancel }}
			onRequestClose={onCancel}
		/>
	);
}
