import { useLocalSearchParams, useRouter } from "expo-router";
import { Text, View } from "react-native";

import {
	useLessonPlan,
	useRefineLessonPlan,
	useRetryLessonPlan,
	useSaveLessonPlanFeedback,
} from "@/api/lesson-plans";
import { CurvedHeader } from "@/components/curved-header";
import { LessonPlanContent } from "@/components/lesson-plan-content";
import { LessonPlanFeedbackForm } from "@/components/lesson-plan-feedback-form";
import { LessonPlanGenerationStatus } from "@/components/lesson-plan-generation-status";
import { LessonPlanRefinementForm } from "@/components/lesson-plan-refinement-form";
import { LessonPlanRefinementNote } from "@/components/lesson-plan-refinement-note";
import { PlanStatusBadge } from "@/components/plan-status-badge";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { apiErrorMessage } from "@/lib/api-error-message";
import { lessonPlanProgressPercent } from "@/lib/lesson-plan-progress";
import {
	canRetryLessonPlan,
	isRefinedLessonPlan,
} from "@/lib/lesson-plan-refinement";

const SCREEN_TITLE = "Planos de Aula";

// TODO: tela não desenhada (`TODO.md` 2.6). O cabeçalho, o bloco de situação da geração e os
// blocos de versão refinada, avaliação e refinamento (Fase 12) são provisórios; as quatro seções
// do conteúdo são decisão da usuária.
export default function LessonPlanScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const goBack = useGoBack("/lesson-plans");
	const planQuery = useLessonPlan(id);
	const retryPlan = useRetryLessonPlan();
	const saveFeedback = useSaveLessonPlanFeedback();
	const refinePlan = useRefineLessonPlan();
	const canWrite = useCanWrite();
	const state = useQueryScreenState([planQuery]);

	const plan = planQuery.data;

	// A versão nova entra por cima deste plano na pilha: o voltar traz de volta o original.
	const requestRefinement = async (instructions: string) => {
		const refinedPlan = await refinePlan.mutateAsync({ id, instructions });
		router.push({
			pathname: "/lesson-plans/[id]",
			params: { id: refinedPlan.id },
		});
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando plano de aula"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton shape="line" />
							<Skeleton />
						</>
					}
				>
					{plan ? (
						<>
							<View className="gap-one">
								<Text
									accessibilityRole="header"
									className="font-sans-semibold text-text text-title"
								>
									{plan.title}
								</Text>
								<Text className="font-sans text-input text-text-muted">
									{plan.subject} • {plan.grade}
								</Text>
							</View>
							<PlanStatusBadge
								status={plan.status}
								progressPercent={lessonPlanProgressPercent(plan.status)}
							/>
							{isRefinedLessonPlan(plan) ? (
								<LessonPlanRefinementNote
									instructions={plan.refinement_instructions}
								/>
							) : null}
							{retryPlan.isError ? (
								<FormAlert message={apiErrorMessage(retryPlan.error)} />
							) : null}
							{plan.status === "COMPLETED" ? (
								// `content` só chega preenchido em `COMPLETED`; o `null` aqui seria resposta fora
								// do contrato, e a tela fica só com o cabeçalho.
								plan.content ? (
									<>
										<LessonPlanContent content={plan.content} />
										<LessonPlanFeedbackForm
											feedback={plan.feedback}
											onSubmit={(answers) =>
												saveFeedback.mutateAsync({ id, ...answers })
											}
										/>
										<LessonPlanRefinementForm onSubmit={requestRefinement} />
									</>
								) : null
							) : (
								<LessonPlanGenerationStatus
									status={plan.status}
									errorMessage={plan.error_message}
									isTakingTooLong={planQuery.isTakingTooLong}
									onReload={() => void planQuery.refetch()}
									isReloading={planQuery.isFetching}
									onRetry={() => retryPlan.mutate(plan.id)}
									isRetrying={retryPlan.isPending}
									isRetryDisabled={!canWrite}
									canRetry={canRetryLessonPlan(plan)}
								/>
							)}
						</>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
