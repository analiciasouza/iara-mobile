import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { useCreateActivity } from "@/api/schedule";
import {
	ActivityForm,
	type ActivityFormValues,
} from "@/components/activity-form";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { useActivityLessonOptions } from "@/hooks/use-activity-lesson-options";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";

// O design mantém "Atividades" no cabeçalho e não dá título ao conteúdo do cadastro.
const HEADER_TITLE = "Atividades";
const ACTIVITIES_ROUTE = "/lesson-plans/activities";

export default function NewActivityScreen() {
	const router = useRouter();
	const goBack = useGoBack(ACTIVITIES_ROUTE);
	// O formulário abre sem data e sem aula: as opções de "Vincular a uma aula" seguem o que for
	// escolhido nele.
	const [activityDay, setActivityDay] = useState<Date | null>(null);
	const [chosenLessonId, setChosenLessonId] = useState<string | null>(null);
	const lessonChoices = useActivityLessonOptions({
		activityDay,
		chosenLessonId,
	});
	const createActivity = useCreateActivity();
	const state = useQueryScreenState(lessonChoices.queries);

	const create = async ({
		title,
		description,
		startsAt,
		lessonId,
		reminderLeadMinutes,
	}: ActivityFormValues) => {
		const activity = await createActivity.mutateAsync({
			title,
			description,
			starts_at: startsAt,
			lesson_id: lessonId,
			reminder_lead_minutes: reminderLeadMinutes,
		});
		// O detalhe da atividade criada toma o lugar do formulário: voltar dali leva a Minhas
		// Atividades, que a invalidação já buscou de novo, e não ao formulário já enviado.
		router.replace({
			pathname: "/lesson-plans/activities/[id]",
			params: { id: activity.id },
		});
	};

	return (
		<Screen header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}>
			<View className="py-four">
				<QueryStateView state={state} loadingLabel="Carregando aulas">
					<ActivityForm
						lessonOptions={lessonChoices.options}
						onDateChange={setActivityDay}
						onLessonChange={setChosenLessonId}
						onSubmit={create}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
