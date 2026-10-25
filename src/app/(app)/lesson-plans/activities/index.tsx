import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, View } from "react-native";

import {
	type ActivityFilter,
	useActivities,
	useLessonsById,
} from "@/api/schedule";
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
import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "@/hooks/use-query-screen-state";
import { activityLessonText, linkedLessonIds } from "@/lib/activity-lesson";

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
	// A API recebe o filtro. Ao trocar de chip, a lista anterior fica na tela até a nova chegar.
	const activitiesQuery = useActivities(filter);
	const activities = activitiesQuery.data ?? [];
	// As aulas dão a disciplina e a turma de cada item vinculado. Cada uma é buscada pelo id, uma
	// vez só por aula, qualquer que seja a data dela.
	const lessonQueries = useLessonsById(linkedLessonIds(activities));
	const state = useQueryScreenState([
		withoutOfflinePlaceholder(activitiesQuery, isOnline),
		...lessonQueries,
	]);

	const lessons = lessonQueries.flatMap(({ data }) => (data ? [data] : []));
	// Só a lista de "Todas" diz se a professora não tem atividade nenhuma (o estado vazio do
	// design, sem chips). Num chip de filtro, a lista vazia é só o filtro sem resultado, e os chips
	// continuam na tela para ela trocar de filtro.
	// A lista de outro chip, mostrada enquanto a de "Todas" chega, também não diz nada.
	const hasActivities =
		filter !== "all" ||
		activitiesQuery.isPlaceholderData ||
		activities.length > 0;
	// Com o filtro carregando ou sem dado (sem rede e sem cache), os chips ficam acima do estado da
	// busca: sem eles, não haveria como voltar a um filtro já carregado.
	const isFilterHeaderOutsideList = filter !== "all" && state.kind !== "ready";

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

	const filterHeader = (
		<View className="gap-three">
			{/* TODO: no design o botão tem o ícone "+" antes do texto; o `Button` não desenha ícone. */}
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
	);

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 pt-four">
				{isFilterHeaderOutsideList ? (
					<View className="pb-three">{filterHeader}</View>
				) : null}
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
						data={activities}
						keyExtractor={(activity) => activity.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						ListHeaderComponent={
							hasActivities ? (
								filterHeader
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
							) : undefined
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
