import { useRouter } from "expo-router";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";
import { FlatList, View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import { useLessonsInWindow } from "@/api/schedule";
import { CurvedHeader } from "@/components/curved-header";
import { DateSelector } from "@/components/date-selector";
import { LessonCard } from "@/components/lesson-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "@/hooks/use-query-screen-state";
import {
	isSameLocalDay,
	localDayAndMonth,
	localToday,
	toUtcWindow,
} from "@/lib/dates";
import { classGroupAndRoom, lessonTopic } from "@/lib/lessons";

const LESSONS_LIST_TEST_ID = "lessons-list";

const SCREEN_TITLE = "Minhas Aulas";
const TODAY_TEXT = "hoje";

export default function LessonsScreen() {
	const router = useRouter();
	const goBack = useGoBack("/lesson-plans");
	const isOnline = useIsOnline();
	const [selectedDay, setSelectedDay] = useState(() => localToday());
	const [isRefreshing, setIsRefreshing] = useState(false);
	// A API recebe o dia selecionado, do primeiro ao último instante dele. Ao trocar de dia, o
	// anterior fica na tela até o novo chegar.
	const lessonsQuery = useLessonsInWindow(
		toUtcWindow(selectedDay, selectedDay),
		{ keepPreviousWindow: true },
	);
	// Os planos dão o tema de cada card (o título do plano vinculado).
	const plansQuery = useAllLessonPlans();
	const state = useQueryScreenState([
		withoutOfflinePlaceholder(lessonsQuery, isOnline),
		plansQuery,
	]);

	const lessons = lessonsQuery.data ?? [];
	const plans = plansQuery.data ?? [];
	const dayText = isSameLocalDay(selectedDay, localToday())
		? TODAY_TEXT
		: `em ${localDayAndMonth(selectedDay)}`;

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		Promise.all([lessonsQuery.refetch(), plansQuery.refetch()]).finally(() =>
			setIsRefreshing(false),
		);
	};

	return (
		<Screen
			scrollable={false}
			header={
				<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack}>
					<View className="pb-two">
						<DateSelector value={selectedDay} onChange={setSelectedDay} />
					</View>
				</CurvedHeader>
			}
		>
			<View className="flex-1 gap-three pt-four">
				{/* O título e o "+" não dependem da lista: ficam na tela enquanto ela carrega ou falha. */}
				<View className="flex-row items-center justify-between gap-two">
					<View className="flex-1">
						<SectionTitle title={`Minhas aulas ${dayText}`} />
					</View>
					<IconButton
						icon={Plus}
						variant="filled"
						accessibilityLabel="Nova aula"
						onPress={() => router.push("/lesson-plans/lessons/new")}
					/>
				</View>
				<QueryStateView
					state={state}
					loadingLabel="Carregando aulas"
					skeleton={
						<>
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					<FlatList
						testID={LESSONS_LIST_TEST_ID}
						data={lessons}
						keyExtractor={(lesson) => lesson.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						ListEmptyComponent={
							<EmptyState
								message={`Você não tem aulas ${dayText}. Toque em “+” para criar uma aula.`}
							/>
						}
						renderItem={({ item: lesson }) => (
							<LessonCard
								subject={lesson.subject}
								classGroupAndRoom={classGroupAndRoom(lesson)}
								topic={lessonTopic(lesson, plans)}
								startsAt={lesson.starts_at}
								endsAt={lesson.ends_at}
								isCanceled={lesson.is_canceled}
								onPress={() =>
									router.push({
										pathname: "/lesson-plans/lessons/[id]",
										params: { id: lesson.id },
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
