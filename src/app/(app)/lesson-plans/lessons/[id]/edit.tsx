import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import { useLesson, useUpdateLesson } from "@/api/schedule";
import { CurvedHeader } from "@/components/curved-header";
import { LessonForm, type LessonFormValues } from "@/components/lesson-form";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { lessonPlanOptions } from "@/lib/lesson-plan-options";

const SCREEN_TITLE = "Editar Aula";
const CANCELED_LESSON_MESSAGE =
	"Esta aula foi cancelada e não pode ser editada.";

export default function EditLessonScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const lessonRoute: Href = {
		pathname: "/lesson-plans/lessons/[id]",
		params: { id },
	};
	const goBack = useGoBack(lessonRoute);
	const lessonQuery = useLesson(id);
	const plansQuery = useAllLessonPlans();
	const updateLesson = useUpdateLesson();
	const state = useQueryScreenState([lessonQuery, plansQuery]);

	const lesson = lessonQuery.data;
	const plans = plansQuery.data ?? [];

	const save = async ({
		subject,
		classGroup,
		startsAt,
		endsAt,
		lessonPlanId,
	}: LessonFormValues) => {
		// `title` e `location` (sala) não são enviados: o design não tem os campos, e a edição mantém
		// os da aula.
		await updateLesson.mutateAsync({
			id,
			changes: {
				subject,
				class_group: classGroup,
				starts_at: startsAt,
				ends_at: endsAt,
				lesson_plan_id: lessonPlanId,
			},
		});
		// Volta para os dados da aula que já estão na pilha; quem abriu a edição direto por um
		// link é levado até eles.
		router.dismissTo(lessonRoute);
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				<SectionTitle title={SCREEN_TITLE} />
				<QueryStateView state={state} loadingLabel="Carregando aula">
					{/* Aula cancelada não tem a ação de editar: quem chega aqui por um link vê o motivo. */}
					{lesson?.is_canceled ? (
						<EmptyState message={CANCELED_LESSON_MESSAGE} />
					) : null}
					{lesson && !lesson.is_canceled ? (
						<LessonForm
							initialLesson={lesson}
							planOptions={lessonPlanOptions(plans)}
							submitLabel="Salvar alterações"
							onSubmit={save}
						/>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
