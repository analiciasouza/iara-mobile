import { useRouter } from "expo-router";
import { View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import { useCreateLesson } from "@/api/schedule";
import { CurvedHeader } from "@/components/curved-header";
import { LessonForm, type LessonFormValues } from "@/components/lesson-form";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { SectionTitle } from "@/components/ui/section-title";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { lessonPlanOptions } from "@/lib/lesson-plan-options";

// O design mantém "Minhas Aulas" no cabeçalho desta tela; o nome dela é o título do conteúdo.
const HEADER_TITLE = "Minhas Aulas";
const CONTENT_TITLE = "Nova aula";
const LESSONS_ROUTE = "/lesson-plans/lessons";

export default function NewLessonScreen() {
	const router = useRouter();
	const goBack = useGoBack(LESSONS_ROUTE);
	const plansQuery = useAllLessonPlans();
	const createLesson = useCreateLesson();
	const state = useQueryScreenState([plansQuery]);
	const plans = plansQuery.data ?? [];

	const create = async ({
		subject,
		classGroup,
		startsAt,
		endsAt,
		lessonPlanId,
	}: LessonFormValues) => {
		// Sem `title`, a aula leva o nome da disciplina; o design não tem campo de sala (`location`).
		const lesson = await createLesson.mutateAsync({
			subject,
			class_group: classGroup,
			starts_at: startsAt,
			ends_at: endsAt,
			lesson_plan_id: lessonPlanId,
		});
		// Dados da aula toma o lugar do formulário: voltar dali leva a Minhas Aulas, e não de novo
		// ao formulário já enviado.
		router.replace({
			pathname: "/lesson-plans/lessons/[id]",
			params: { id: lesson.id },
		});
	};

	return (
		<Screen header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				<SectionTitle title={CONTENT_TITLE} />
				<QueryStateView state={state} loadingLabel="Carregando planos de aula">
					<LessonForm
						planOptions={lessonPlanOptions(plans)}
						submitLabel="Criar aula"
						onSubmit={create}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
