import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { useLessonPlan, useRetryLessonPlan } from "@/api/lesson-plans";
import { CurvedHeader } from "@/components/curved-header";
import { LessonPlanContent } from "@/components/lesson-plan-content";
import { LessonPlanGenerationStatus } from "@/components/lesson-plan-generation-status";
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

const SCREEN_TITLE = "Planos de Aula";

// TODO: tela não desenhada (`TODO.md` 2.6). O cabeçalho e o bloco de situação da geração são
// provisórios; as quatro seções do conteúdo são decisão da usuária.
export default function LessonPlanScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const goBack = useGoBack("/lesson-plans");
	const planQuery = useLessonPlan(id);
	const retryPlan = useRetryLessonPlan();
	const canWrite = useCanWrite();
	const state = useQueryScreenState([planQuery]);

	const plan = planQuery.data;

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
							{retryPlan.isError ? (
								<FormAlert message={apiErrorMessage(retryPlan.error)} />
							) : null}
							{plan.status === "COMPLETED" ? (
								// `content` só chega preenchido em `COMPLETED`; o `null` aqui seria resposta fora
								// do contrato, e a tela fica só com o cabeçalho.
								plan.content ? (
									<LessonPlanContent content={plan.content} />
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
								/>
							)}
						</>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
