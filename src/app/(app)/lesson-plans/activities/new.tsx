import { useRouter } from "expo-router";
import { View } from "react-native";

import { useCreateActivity, useLessons } from "@/api/schedule";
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

// O design mantém "Atividades" no cabeçalho e não dá título ao conteúdo do cadastro.
const HEADER_TITLE = "Atividades";
const ACTIVITIES_ROUTE = "/lesson-plans/activities";

export default function NewActivityScreen() {
	const router = useRouter();
	const goBack = useGoBack(ACTIVITIES_ROUTE);
	// As aulas são as opções de "Vincular a uma aula": a lista inteira, sem janela de datas, por
	// decisão da usuária em 14 de outubro de 2026 (`TODO.md` 1.5).
	const lessonsQuery = useLessons();
	const createActivity = useCreateActivity();
	const state = useQueryScreenState([lessonsQuery]);
	const lessons = lessonsQuery.data ?? [];

	const create = async ({
		title,
		description,
		startsAt,
		lessonId,
	}: ActivityFormValues) => {
		await createActivity.mutateAsync({
			title,
			description,
			starts_at: startsAt,
			lesson_id: lessonId,
		});
		// A resposta não traz o `id` da atividade criada: o app volta para Minhas Atividades, que
		// a invalidação já buscou de novo.
		router.dismissTo(ACTIVITIES_ROUTE);
	};

	return (
		<Screen header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}>
			<View className="py-four">
				<QueryStateView state={state} loadingLabel="Carregando aulas">
					<ActivityForm
						lessonOptions={lessonOptions(lessons)}
						onSubmit={create}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
