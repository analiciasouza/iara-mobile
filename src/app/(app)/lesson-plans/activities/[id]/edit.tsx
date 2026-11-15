import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { useActivity, useUpdateActivity } from "@/api/schedule";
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
import { toLocal } from "@/lib/dates";

// A edição não foi desenhada (`TODO.md` 2.14): por decisão da usuária em 14 de outubro de 2026,
// ela é o formulário do cadastro, preenchido com a atividade, sob o mesmo cabeçalho.
const HEADER_TITLE = "Atividades";

export default function EditActivityScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const activityRoute: Href = {
		pathname: "/lesson-plans/activities/[id]",
		params: { id },
	};
	const goBack = useGoBack(activityRoute);
	const activityQuery = useActivity(id);
	const activity = activityQuery.data;
	// O que a professora mudou no formulário; até mudar, valem o dia e a aula da atividade.
	const [changedDay, setChangedDay] = useState<Date | null>(null);
	const [changedLessonId, setChangedLessonId] = useState<
		string | null | undefined
	>(undefined);
	// A aula vinculada continua entre as opções, e marcada, mesmo fora da janela.
	const lessonChoices = useActivityLessonOptions({
		activityDay: changedDay ?? (activity ? toLocal(activity.starts_at) : null),
		chosenLessonId:
			changedLessonId === undefined
				? (activity?.lesson ?? null)
				: changedLessonId,
		enabled: activity !== undefined,
	});
	const updateActivity = useUpdateActivity();
	const state = useQueryScreenState([activityQuery, ...lessonChoices.queries]);

	const save = async ({
		title,
		description,
		startsAt,
		lessonId,
		reminderLeadMinutes,
	}: ActivityFormValues) => {
		await updateActivity.mutateAsync({
			id,
			changes: {
				title,
				description,
				starts_at: startsAt,
				lesson_id: lessonId,
				reminder_lead_minutes: reminderLeadMinutes,
			},
		});
		// Volta para o detalhe que já está na pilha; quem abriu a edição direto por um link é
		// levado até ele.
		router.dismissTo(activityRoute);
	};

	return (
		<Screen header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}>
			<View className="py-four">
				<QueryStateView state={state} loadingLabel="Carregando atividade">
					{activity ? (
						<ActivityForm
							initialActivity={activity}
							lessonOptions={lessonChoices.options}
							onDateChange={setChangedDay}
							onLessonChange={setChangedLessonId}
							onSubmit={save}
						/>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
