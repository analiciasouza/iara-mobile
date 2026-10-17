import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { CurvedHeader } from "@/components/curved-header";
import { LessonPlanGenerationStatus } from "@/components/lesson-plan-generation-status";
import { MarkdownText } from "@/components/markdown-text";
import { PlanStatusBadge } from "@/components/plan-status-badge";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { apiErrorMessage } from "@/lib/api-error-message";
import {
	mockedLessonPlanContent,
	mockedProgressPercent,
	useLessonPlan,
	useRetryLessonPlan,
} from "@/mocks/lesson-plans";

const SCREEN_TITLE = "Planos de Aula";
const SAMPLE_CONTENT_NOTICE =
	"Conteúdo de exemplo: a geração pela IARA ainda não está integrada ao aplicativo.";

// TODO: tela não desenhada (`TODO.md` 2.6) e geração mockada (`TODO.md` 5.14). O layout é
// provisório, e o texto do plano é o conteúdo de exemplo do mock, igual para todo plano.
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
								progressPercent={mockedProgressPercent(plan.status)}
							/>
							{retryPlan.isError ? (
								<FormAlert message={apiErrorMessage(retryPlan.error)} />
							) : null}
							{plan.status === "COMPLETED" ? (
								<>
									<Text className="font-sans text-caption text-text-muted">
										{SAMPLE_CONTENT_NOTICE}
									</Text>
									<MarkdownText source={mockedLessonPlanContent(plan)} />
								</>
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
