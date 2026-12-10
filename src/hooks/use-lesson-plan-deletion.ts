import { useState } from "react";

import { type LessonPlan, useDeleteLessonPlan } from "@/api/lesson-plans";
import type { FormAlertTone } from "@/components/ui/form-alert";
import { apiErrorMessage } from "@/lib/api-error-message";

export type LessonPlanDeletionFeedback = {
	tone: FormAlertTone;
	message: string;
};

export const PLAN_DELETED_MESSAGE = "Plano de aula excluído.";

/**
 * Exclusão de um plano de aula a partir de uma lista: o plano à espera de confirmação, o envio e
 * o resultado, que a tela mostra num alerta. A confirmação é o `LessonPlanDeleteModal`.
 */
export function useLessonPlanDeletion() {
	const deletePlan = useDeleteLessonPlan();
	const [planToDelete, setPlanToDelete] = useState<LessonPlan | null>(null);
	const [feedback, setFeedback] = useState<LessonPlanDeletionFeedback | null>(
		null,
	);

	const cancelDeletion = () => {
		// Com a exclusão a caminho, fechar o modal esconderia o andamento e o resultado.
		if (!deletePlan.isPending) {
			setPlanToDelete(null);
		}
	};

	const confirmDeletion = (plan: LessonPlan) => {
		setFeedback(null);
		deletePlan.mutate(plan.id, {
			onSuccess: () =>
				setFeedback({ tone: "success", message: PLAN_DELETED_MESSAGE }),
			onError: (error) =>
				setFeedback({ tone: "error", message: apiErrorMessage(error) }),
			onSettled: () => setPlanToDelete(null),
		});
	};

	return {
		planToDelete,
		feedback,
		isDeleting: deletePlan.isPending,
		askToDelete: setPlanToDelete,
		cancelDeletion,
		confirmDeletion,
	};
}
