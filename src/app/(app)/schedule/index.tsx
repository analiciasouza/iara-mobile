import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { useState } from "react";
import { SectionList, Text, View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import {
	type Activity,
	type Lesson,
	useActivities,
	useLessonsById,
	useLessonsInWindow,
} from "@/api/schedule";
import { ActivityItem } from "@/components/activity-item";
import { CurvedHeader } from "@/components/curved-header";
import { LessonCard } from "@/components/lesson-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { WeekLessonsSummary } from "@/components/week-lessons-summary";
import { WeekStrip } from "@/components/week-strip";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useOpenInAnotherTab } from "@/hooks/use-open-in-another-tab";
import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "@/hooks/use-query-screen-state";
import { activityLessonText, linkedLessonIds } from "@/lib/activity-lesson";
import {
	addLocalDays,
	addLocalWeeks,
	compareInstants,
	isSameLocalDay,
	isWithinUtcWindow,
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
const SELECTED_DAY_SECTION_TITLE = "Compromissos do dia";
const UPCOMING_SECTION_TITLE = "Próximas aulas";
const NOTHING_TODAY_MESSAGE = "Nenhum compromisso hoje.";
const NOTHING_ON_SELECTED_DAY_MESSAGE = "Nenhum compromisso neste dia.";
const NO_OTHER_LESSONS_THIS_WEEK_MESSAGE = "Nenhuma outra aula nesta semana.";
const NO_LESSONS_THIS_WEEK_MESSAGE = "Nenhuma aula nesta semana.";
const LESSONS_ROUTE = "/lesson-plans/lessons";

// Compromisso da seção do dia: uma aula ou uma atividade, cada uma com o próprio card.
type ScheduleItem =
	| { kind: "lesson"; lesson: Lesson }
	| { kind: "activity"; activity: Activity };

type ScheduleSection = {
	key: string;
	title: string;
	// Linha de apoio abaixo do título, como a data do dia em "Compromissos de hoje".
	subtitle: string | null;
	emptyMessage: string;
	data: ScheduleItem[];
};

function startsAtOf(item: ScheduleItem): string {
	return item.kind === "lesson"
		? item.lesson.starts_at
		: item.activity.starts_at;
}

function asLessonItems(lessons: readonly Lesson[]): ScheduleItem[] {
	return lessons.map((lesson) => ({ kind: "lesson", lesson }));
}

function asActivityItems(activities: readonly Activity[]): ScheduleItem[] {
	return activities.map((activity) => ({ kind: "activity", activity }));
}

function byStartTime(item: ScheduleItem, otherItem: ScheduleItem): number {
	return compareInstants(startsAtOf(item), startsAtOf(otherItem));
}

export default function ScheduleScreen() {
	// Aulas e atividades moram na aba Planos de Aula: a Agenda as abre naquela aba.
	const openInAnotherTab = useOpenInAnotherTab();
	const goBack = useGoBack("/");
	const isOnline = useIsOnline();
	const today = localToday();
	// Segunda-feira da semana exibida. A semana começa na de hoje.
	const [weekStart, setWeekStart] = useState(() =>
		localWeekStart(localToday()),
	);
	// Dia tocado na faixa, sempre dentro da semana exibida. Começa em hoje.
	const [selectedDay, setSelectedDay] = useState(() => localToday());
	const [isRefreshing, setIsRefreshing] = useState(false);
	const weekEnd = localWeekEnd(weekStart);
	const isCurrentWeek = isSameLocalDay(weekStart, localWeekStart(today));
	const isTodaySelected = isSameLocalDay(selectedDay, today);

	// A API recebe a semana exibida, de segunda a domingo; o resumo, o dia selecionado e "Próximas
	// aulas" são recortados dela. Ao trocar de semana, a anterior fica na tela até a nova chegar.
	const weekQuery = useLessonsInWindow(toUtcWindow(weekStart, weekEnd), {
		keepPreviousWindow: true,
	});
	// A listagem de atividades não aceita janela de datas: o dia selecionado é recortado dela.
	const activitiesQuery = useActivities("all");
	// Os planos dão o tema de cada card (o título do plano vinculado).
	const plansQuery = useAllLessonPlans();

	const weekLessons = weekQuery.data ?? [];
	const selectedDayWindow = toUtcWindow(selectedDay, selectedDay);
	const selectedDayActivities = (activitiesQuery.data ?? []).filter(
		(activity) => isWithinUtcWindow(activity.starts_at, selectedDayWindow),
	);
	// A aula vinculada dá a disciplina e a turma de cada atividade. A da semana exibida já está em
	// cache; a de outra data é buscada pelo id, como em Minhas Atividades.
	const linkedLessonQueries = useLessonsById(
		linkedLessonIds(selectedDayActivities),
	);
	// A aula vinculada não segura a tela: enquanto ela não chega, o item diz "Aula indisponível",
	// e o resto da Agenda continua visível.
	const state = useQueryScreenState([
		withoutOfflinePlaceholder(weekQuery, isOnline),
		activitiesQuery,
		plansQuery,
	]);

	const linkedLessons = [
		...weekLessons,
		...linkedLessonQueries.flatMap(({ data }) => (data ? [data] : [])),
	];
	const plans = plansQuery.data ?? [];
	const selectedDayItems = [
		...asLessonItems(
			weekLessons.filter((lesson) =>
				isWithinUtcWindow(lesson.starts_at, selectedDayWindow),
			),
		),
		...asActivityItems(selectedDayActivities),
	].sort(byStartTime);
	// "Próximas aulas" é o resto da semana exibida: na de hoje, de amanhã até domingo; nas
	// outras, a semana inteira. O dia selecionado sai dela, porque já tem a própria seção.
	const upcomingWindow = toUtcWindow(
		isCurrentWeek ? addLocalDays(today, 1) : weekStart,
		weekEnd,
	);
	const upcomingLessons = weekLessons.filter(
		(lesson) =>
			isWithinUtcWindow(lesson.starts_at, upcomingWindow) &&
			!isWithinUtcWindow(lesson.starts_at, selectedDayWindow),
	);
	const sections: ScheduleSection[] = [
		{
			key: "selected-day",
			title: isTodaySelected ? TODAY_SECTION_TITLE : SELECTED_DAY_SECTION_TITLE,
			subtitle: localLongDate(selectedDay),
			emptyMessage: isTodaySelected
				? NOTHING_TODAY_MESSAGE
				: NOTHING_ON_SELECTED_DAY_MESSAGE,
			data: selectedDayItems,
		},
		{
			key: "upcoming",
			title: UPCOMING_SECTION_TITLE,
			subtitle: null,
			// Fora da semana de hoje, "outra" só cabe quando a semana tem aula, no dia selecionado.
			emptyMessage:
				isCurrentWeek || weekLessons.length > 0
					? NO_OTHER_LESSONS_THIS_WEEK_MESSAGE
					: NO_LESSONS_THIS_WEEK_MESSAGE,
			data: asLessonItems(upcomingLessons),
		},
	];

	const showWeek = (newWeekStart: Date) => {
		setWeekStart(newWeekStart);
		// Na semana de hoje, volta a hoje; nas outras, começa na segunda-feira.
		setSelectedDay(
			isSameLocalDay(newWeekStart, localWeekStart(today))
				? today
				: newWeekStart,
		);
	};

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		Promise.all([
			weekQuery.refetch(),
			activitiesQuery.refetch(),
			plansQuery.refetch(),
			...linkedLessonQueries.map((lessonQuery) => lessonQuery.refetch()),
		]).finally(() => setIsRefreshing(false));
	};

	const openLesson = (lesson: Lesson) =>
		openInAnotherTab({
			pathname: "/lesson-plans/lessons/[id]",
			params: { id: lesson.id },
		});

	const openActivity = (activity: Activity) =>
		openInAnotherTab({
			pathname: "/lesson-plans/activities/[id]",
			params: { id: activity.id },
		});

	return (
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
						keyExtractor={(item) =>
							item.kind === "lesson"
								? `lesson-${item.lesson.id}`
								: `activity-${item.activity.id}`
						}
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
									onDetailsPress={() => openInAnotherTab(LESSONS_ROUTE)}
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
											onPress={() => showWeek(addLocalWeeks(weekStart, -1))}
										/>
										<IconButton
											icon={ChevronRight}
											accessibilityLabel="Próxima semana"
											onPress={() => showWeek(addLocalWeeks(weekStart, 1))}
										/>
									</View>
									<WeekStrip
										week={weekStart}
										today={today}
										selectedDay={selectedDay}
										onSelectDay={setSelectedDay}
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
						renderSectionFooter={({ section }) =>
							section.data.length === 0 ? (
								<EmptyState message={section.emptyMessage} />
							) : null
						}
						// TODO: o PDF desenha uma linha compacta (ícone, título, disciplina e seta), diferente
						// do `LessonCard`. Por decisão da usuária em 15 de outubro de 2026, a Agenda reaproveita
						// o card de Minhas Aulas até a linha ser desenhada como componente.
						renderItem={({ item }) =>
							item.kind === "lesson" ? (
								<LessonCard
									subject={item.lesson.subject}
									classGroupAndRoom={classGroupAndRoom(item.lesson)}
									topic={lessonTopic(item.lesson, plans)}
									startsAt={item.lesson.starts_at}
									endsAt={item.lesson.ends_at}
									isCanceled={item.lesson.is_canceled}
									onPress={() => openLesson(item.lesson)}
								/>
							) : (
								<ActivityItem
									title={item.activity.title}
									lessonText={activityLessonText(
										item.activity.lesson,
										linkedLessons,
									)}
									startsAt={item.activity.starts_at}
									isDone={item.activity.is_done}
									onPress={() => openActivity(item.activity)}
								/>
							)
						}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
