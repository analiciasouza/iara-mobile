import { useRouter } from "expo-router";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useState } from "react";
import { SectionList, Text, View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import { type Lesson, useLessonsInWindow } from "@/api/schedule";
import { CreateShortcutButton } from "@/components/create-shortcut-button";
import { CurvedHeader } from "@/components/curved-header";
import { LessonCard } from "@/components/lesson-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { FloatingActionButtonSpacer } from "@/components/ui/floating-action-button";
import { IconButton } from "@/components/ui/icon-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { WeekLessonsSummary } from "@/components/week-lessons-summary";
import { WeekStrip } from "@/components/week-strip";
import { useCreateShortcuts } from "@/hooks/use-create-shortcuts";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "@/hooks/use-query-screen-state";
import {
	addLocalDays,
	addLocalWeeks,
	isSameLocalDay,
	isWithinUtcWindow,
	localDayKey,
	localLongDate,
	localMonthAndYear,
	localToday,
	localWeekEnd,
	localWeekStart,
	toUtcWindow,
} from "@/lib/dates";
import {
	classGroupAndRoom,
	lessonTopic,
	scheduledLessonCount,
} from "@/lib/lessons";

const SCHEDULE_LIST_TEST_ID = "schedule-list";

const SCREEN_TITLE = "Agenda";
const TODAY_SECTION_TITLE = "Compromissos de hoje";
const UPCOMING_SECTION_TITLE = "Próximas aulas";
const NO_LESSONS_TODAY_MESSAGE = "Nenhuma aula hoje.";
const NO_OTHER_LESSONS_THIS_WEEK_MESSAGE = "Nenhuma outra aula nesta semana.";
const NO_LESSONS_THIS_WEEK_MESSAGE = "Nenhuma aula nesta semana.";
const LESSONS_ROUTE = "/lesson-plans/lessons";

type ScheduleSection = {
	key: string;
	title: string;
	// Linha de apoio abaixo do título, como a data de hoje em "Compromissos de hoje".
	subtitle: string | null;
	emptyMessage: string;
	data: Lesson[];
};

export default function ScheduleScreen() {
	const router = useRouter();
	const goBack = useGoBack("/");
	const { openNewLesson, openNewActivity } = useCreateShortcuts();
	const isOnline = useIsOnline();
	const today = localToday();
	// Segunda-feira da semana exibida. A semana começa na de hoje.
	const [weekStart, setWeekStart] = useState(() =>
		localWeekStart(localToday()),
	);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const weekEnd = localWeekEnd(weekStart);
	const currentWeekStart = localWeekStart(today);
	const isCurrentWeek = isSameLocalDay(weekStart, currentWeekStart);

	// A API recebe a semana exibida, de segunda a domingo; o resumo e "Próximas aulas" são
	// recortados dela. Ao trocar de semana, a anterior fica na tela até a nova chegar.
	const weekQuery = useLessonsInWindow(toUtcWindow(weekStart, weekEnd), {
		keepPreviousWindow: true,
	});
	// "Compromissos de hoje" é sempre o dia de hoje, qualquer que seja a semana exibida: ele é
	// recortado da semana de hoje, que é a mesma busca (e o mesmo cache) enquanto ela for a exibida.
	const currentWeekQuery = useLessonsInWindow(
		toUtcWindow(currentWeekStart, localWeekEnd(currentWeekStart)),
	);
	// Os planos dão o tema de cada card (o título do plano vinculado).
	const plansQuery = useAllLessonPlans();
	const state = useQueryScreenState([
		withoutOfflinePlaceholder(weekQuery, isOnline),
		currentWeekQuery,
		plansQuery,
	]);

	const weekLessons = weekQuery.data ?? [];
	const todayWindow = toUtcWindow(today, today);
	const todayLessons = (currentWeekQuery.data ?? []).filter((lesson) =>
		isWithinUtcWindow(lesson.starts_at, todayWindow),
	);
	const plans = plansQuery.data ?? [];
	// "Próximas aulas" é o resto da semana exibida: na de hoje, de amanhã até domingo; nas
	// outras, a semana inteira.
	const upcomingWindow = toUtcWindow(
		isCurrentWeek ? addLocalDays(today, 1) : weekStart,
		weekEnd,
	);
	const sections: ScheduleSection[] = [
		{
			key: "today",
			title: TODAY_SECTION_TITLE,
			subtitle: localLongDate(today),
			emptyMessage: NO_LESSONS_TODAY_MESSAGE,
			data: todayLessons,
		},
		{
			key: "upcoming",
			title: UPCOMING_SECTION_TITLE,
			subtitle: null,
			emptyMessage: isCurrentWeek
				? NO_OTHER_LESSONS_THIS_WEEK_MESSAGE
				: NO_LESSONS_THIS_WEEK_MESSAGE,
			data: weekLessons.filter((lesson) =>
				isWithinUtcWindow(lesson.starts_at, upcomingWindow),
			),
		},
	];

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		// Na semana atual as duas buscas de aulas são uma só: pedir as duas a faria duas vezes.
		const lessonRefetches = isCurrentWeek
			? [weekQuery.refetch()]
			: [weekQuery.refetch(), currentWeekQuery.refetch()];
		Promise.all([...lessonRefetches, plansQuery.refetch()]).finally(() =>
			setIsRefreshing(false),
		);
	};

	const openDay = (day: Date) =>
		router.push({
			pathname: "/schedule/day/[date]",
			params: { date: localDayKey(day) },
		});

	return (
		// O "+" flutua sobre a tela inteira, e não dentro da margem do conteúdo.
		<View className="flex-1">
			<Screen
				scrollable={false}
				header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}
			>
				<View className="flex-1 gap-three pt-four">
					<QueryStateView
						state={state}
						loadingLabel="Carregando agenda"
						skeleton={
							<>
								<Skeleton />
								<Skeleton shape="line" />
								<Skeleton />
								<Skeleton shape="line" />
								<Skeleton />
							</>
						}
					>
						<SectionList
							testID={SCHEDULE_LIST_TEST_ID}
							sections={sections}
							keyExtractor={(lesson) => lesson.id}
							stickySectionHeadersEnabled={false}
							showsVerticalScrollIndicator={false}
							contentContainerClassName="gap-three pb-four"
							refreshing={isRefreshing}
							onRefresh={refresh}
							ListHeaderComponent={
								<View className="gap-four">
									<WeekLessonsSummary
										lessonCount={scheduledLessonCount(weekLessons)}
										// Minhas Aulas abre no dia de hoje, o padrão daquela tela (decisão de 15 de
										// outubro de 2026).
										onDetailsPress={() => router.push(LESSONS_ROUTE)}
									/>
									<View className="gap-two">
										<View className="flex-row items-center gap-one">
											<View className="flex-1">
												{/* O mês é o do primeiro dia da semana exibida. */}
												<SectionTitle title={localMonthAndYear(weekStart)} />
											</View>
											{/* A seta de voltar não está no design: foi pedida pela usuária em 15 de
										outubro de 2026, junto com a de avançar uma semana. */}
											<IconButton
												icon={ChevronLeft}
												accessibilityLabel="Semana anterior"
												onPress={() =>
													setWeekStart(addLocalWeeks(weekStart, -1))
												}
											/>
											<IconButton
												icon={ChevronRight}
												accessibilityLabel="Próxima semana"
												onPress={() =>
													setWeekStart(addLocalWeeks(weekStart, 1))
												}
											/>
										</View>
										<WeekStrip
											week={weekStart}
											today={today}
											onDayPress={openDay}
										/>
									</View>
								</View>
							}
							renderSectionHeader={({ section }) => (
								<View className="gap-half pt-two">
									<SectionTitle title={section.title} />
									{section.subtitle ? (
										<Text className="font-sans text-caption text-text-muted uppercase">
											{section.subtitle}
										</Text>
									) : null}
								</View>
							)}
							ListFooterComponent={<FloatingActionButtonSpacer />}
							renderSectionFooter={({ section }) =>
								section.data.length === 0 ? (
									<EmptyState message={section.emptyMessage} />
								) : null
							}
							// TODO: o PDF desenha uma linha compacta (ícone, título, disciplina e seta), diferente
							// do `LessonCard`. Por decisão da usuária em 15 de outubro de 2026, a Agenda reaproveita
							// o card de Minhas Aulas até a linha ser desenhada como componente.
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
			<CreateShortcutButton
				onNewLesson={openNewLesson}
				onNewActivity={openNewActivity}
			/>
		</View>
	);
}
