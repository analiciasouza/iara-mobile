import { type Href, useLocalSearchParams, useRouter } from "expo-router";
import { View } from "react-native";

import { useActivity, useLessons, useUpdateActivity } from "@/api/schedule";
import {
	ActivityForm,
	type ActivityFormValues,
} from "@/components/activity-form";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { lessonOptions } from "@/lib/lesson-options";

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
	const lessonsQuery = useLessons();
	const updateActivity = useUpdateActivity();
	const state = useQueryScreenState([activityQuery, lessonsQuery]);

	const activity = activityQuery.data;
	const lessons = lessonsQuery.data ?? [];

	const save = async ({
		title,
		description,
		startsAt,
		lessonId,
	}: ActivityFormValues) => {
		await updateActivity.mutateAsync({
			id,
			changes: {
				title,
				description,
				starts_at: startsAt,
				lesson_id: lessonId,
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
							lessonOptions={lessonOptions(lessons)}
							onSubmit={save}
						/>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
