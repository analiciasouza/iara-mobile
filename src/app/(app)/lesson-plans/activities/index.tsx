import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import { useActivities, useLessonsById } from "@/api/schedule";
import { ActivityItem } from "@/components/activity-item";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { activityLessonText, linkedLessonIds } from "@/lib/activity-lesson";
import {
	type ActivityFilter,
	mockedActivitiesByFilter,
} from "@/mocks/activities";

const ACTIVITIES_LIST_TEST_ID = "activities-list";

const HEADER_TITLE = "Atividades";
const NEW_ACTIVITY_ROUTE = "/lesson-plans/activities/new";

const FILTERS: readonly { value: ActivityFilter; label: string }[] = [
	{ value: "all", label: "Todas" },
	{ value: "with-lesson", label: "Com aula" },
	{ value: "standalone", label: "Avulsas" },
];

// Textos do app: o design não mostra o filtro sem resultado.
const EMPTY_FILTER_MESSAGE: Record<ActivityFilter, string> = {
	all: "Você ainda não tem atividades.",
	"with-lesson": "Nenhuma atividade vinculada a uma aula.",
	standalone: "Nenhuma atividade avulsa.",
};

export default function ActivitiesScreen() {
	const router = useRouter();
	const goBack = useGoBack("/lesson-plans");
	const isOnline = useIsOnline();
	const [filter, setFilter] = useState<ActivityFilter>("all");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const activitiesQuery = useActivities();
	const activities = activitiesQuery.data ?? [];
	// As aulas dão a disciplina e a turma de cada item vinculado. Cada uma é buscada pelo id, uma
	// vez só por aula, qualquer que seja a data dela.
	const lessonQueries = useLessonsById(linkedLessonIds(activities));
	const state = useQueryScreenState([activitiesQuery, ...lessonQueries]);

	const lessons = lessonQueries.flatMap(({ data }) => (data ? [data] : []));
	const hasActivities = activities.length > 0;
	// TODO: a listagem não filtra por tipo (`TODO.md` 1.5): o recorte é do mock, sobre todas as
	// atividades já carregadas.
	const visibleActivities = mockedActivitiesByFilter(activities, filter);

	const openNewActivity = () => router.push(NEW_ACTIVITY_ROUTE);

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		Promise.all([
			activitiesQuery.refetch(),
			...lessonQueries.map((lessonQuery) => lessonQuery.refetch()),
		]).finally(() => setIsRefreshing(false));
	};

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 pt-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando atividades"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					<FlatList
						testID={ACTIVITIES_LIST_TEST_ID}
						data={visibleActivities}
						keyExtractor={(activity) => activity.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						ListHeaderComponent={
							hasActivities ? (
								<View className="gap-three">
									{/* TODO: no design o botão tem o ícone "+" antes do texto; o `Button` não
									desenha ícone. */}
									<Button label="Nova atividade" onPress={openNewActivity} />
									<View className="flex-row justify-center gap-two">
										{FILTERS.map(({ value, label }) => (
											<Chip
												key={value}
												variant="filter"
												label={label}
												selected={filter === value}
												onPress={() => setFilter(value)}
											/>
										))}
									</View>
									<SectionTitle title="Minhas atividades" />
								</View>
							) : (
								// Estado vazio do design: só o botão de cadastro e o título.
								<View className="gap-four">
									<Button
										label="Cadastrar Atividades"
										onPress={openNewActivity}
									/>
									<SectionTitle title="Minhas Atividades" />
								</View>
							)
						}
						ListEmptyComponent={
							hasActivities ? (
								<EmptyState message={EMPTY_FILTER_MESSAGE[filter]} />
							) : null
						}
						renderItem={({ item: activity }) => (
							<ActivityItem
								title={activity.title}
								lessonText={activityLessonText(activity.lesson, lessons)}
								startsAt={activity.starts_at}
								isDone={activity.is_done}
								onPress={() =>
									router.push({
										pathname: "/lesson-plans/activities/[id]",
										params: { id: activity.id },
									})
								}
							/>
						)}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
