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
import { mockedLessonTitle } from "@/mocks/lessons";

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
		location,
		startsAt,
		endsAt,
		lessonPlanId,
	}: LessonFormValues) => {
		await createLesson.mutateAsync({
			// TODO: `title` é obrigatório na API e o design não o pergunta (`TODO.md` 1.4): o mock
			// o deriva do nome da disciplina.
			title: mockedLessonTitle(subject),
			subject,
			// TODO: o campo "Turma" não tem lugar próprio na API (`TODO.md` 1.4): vai em `location`.
			location,
			starts_at: startsAt,
			ends_at: endsAt,
			lesson_plan_id: lessonPlanId,
		});
		// A resposta não traz o `id` da aula criada (`TODO.md` 1.4): o app volta para Minhas Aulas.
		// A lista que já está na pilha é reaproveitada, e continua no dia que estava selecionado.
		router.dismissTo(LESSONS_ROUTE);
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
