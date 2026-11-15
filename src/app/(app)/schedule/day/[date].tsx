import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { SectionList, View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import {
	type Activity,
	type Lesson,
	useActivities,
	useLessonsById,
	useLessonsInWindow,
} from "@/api/schedule";
import { ActivityItem } from "@/components/activity-item";
import { CreateShortcutButton } from "@/components/create-shortcut-button";
import { CurvedHeader } from "@/components/curved-header";
import { LessonCard } from "@/components/lesson-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { FloatingActionButtonSpacer } from "@/components/ui/floating-action-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { useCreateShortcuts } from "@/hooks/use-create-shortcuts";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { activityLessonText, linkedLessonIds } from "@/lib/activity-lesson";
import {
	compareInstants,
	isWithinUtcWindow,
	localShortWeekdayDayAndMonth,
	parseLocalDayKey,
	toUtcWindow,
} from "@/lib/dates";
import { classGroupAndRoom, lessonTopic } from "@/lib/lessons";

const DAY_LIST_TEST_ID = "schedule-day-list";

const SCHEDULE_ROUTE = "/schedule";
const LESSONS_SECTION_TITLE = "Aulas";
const ACTIVITIES_SECTION_TITLE = "Atividades";
// Textos do app: o design não tem esta tela (decisão da usuária em 15 de novembro de 2026).
const NO_LESSONS_MESSAGE = "Nenhuma aula neste dia.";
const NO_ACTIVITIES_MESSAGE = "Nenhuma atividade neste dia.";

type DayItem =
	| { kind: "lesson"; lesson: Lesson }
	| { kind: "activity"; activity: Activity };

type DaySection = {
	key: string;
	title: string;
	emptyMessage: string;
	data: DayItem[];
};

/** Compromissos de um dia da Agenda, aberto pela faixa de dias, em `/schedule/day/AAAA-MM-DD`. */
export default function ScheduleDayScreen() {
	const { date } = useLocalSearchParams<{ date: string }>();
	const day = parseLocalDayKey(date);

	// O endereço pode chegar de um link com uma data que não existe: a Agenda é o lugar certo.
	if (!day) {
		return <Redirect href={SCHEDULE_ROUTE} />;
	}

	return <ScheduleDay day={day} />;
}

type ScheduleDayProps = {
	// O dia aberto, à 0h do relógio local.
	day: Date;
};

function ScheduleDay({ day }: ScheduleDayProps) {
	const router = useRouter();
	const goBack = useGoBack(SCHEDULE_ROUTE);
	const shortcuts = useCreateShortcuts(day);
	const isOnline = useIsOnline();
	const [isRefreshing, setIsRefreshing] = useState(false);
	const dayWindow = toUtcWindow(day, day);

	// As aulas vêm filtradas pela API. Quem chega da Agenda já tem a semana em cache: o dia sai
	// dela na hora e, sem rede, continua legível.
	const lessonsQuery = useLessonsInWindow(dayWindow, {
		initialFromWiderWindow: true,
	});
	// TODO: `GET /schedule/activities/` não filtra por data. O dia é recortado no app, de todas as
	// atividades, a mesma lista de Minhas Atividades, até a API aceitar a janela.
	const activitiesQuery = useActivities("all");
	const dayActivities = (activitiesQuery.data ?? [])
		.filter((activity) => isWithinUtcWindow(activity.starts_at, dayWindow))
		.sort((activity, otherActivity) =>
			compareInstants(activity.starts_at, otherActivity.starts_at),
		);
	// As aulas vinculadas dão a disciplina e a turma de cada atividade, qualquer que seja a data.
	const linkedLessonQueries = useLessonsById(linkedLessonIds(dayActivities));
	// Os planos dão o tema de cada card de aula (o título do plano vinculado).
	const plansQuery = useAllLessonPlans();
	const state = useQueryScreenState([
		lessonsQuery,
		activitiesQuery,
		plansQuery,
		...linkedLessonQueries,
	]);

	const plans = plansQuery.data ?? [];
	const linkedLessons = linkedLessonQueries.flatMap(({ data }) =>
		data ? [data] : [],
	);
	const sections: DaySection[] = [
		{
			key: "lessons",
			title: LESSONS_SECTION_TITLE,
			emptyMessage: NO_LESSONS_MESSAGE,
			data: (lessonsQuery.data ?? []).map((lesson) => ({
				kind: "lesson",
				lesson,
			})),
		},
		{
			key: "activities",
			title: ACTIVITIES_SECTION_TITLE,
			emptyMessage: NO_ACTIVITIES_MESSAGE,
			data: dayActivities.map((activity) => ({ kind: "activity", activity })),
		},
	];

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		Promise.all([
			lessonsQuery.refetch(),
			activitiesQuery.refetch(),
			plansQuery.refetch(),
			...linkedLessonQueries.map((lessonQuery) => lessonQuery.refetch()),
		]).finally(() => setIsRefreshing(false));
	};

	// Os detalhes ficam na pilha de Planos de Aula; a âncora põe a primeira tela da aba por baixo,
	// para o voltar cair nela, e não no Início.
	const openLesson = (lesson: Lesson) =>
		router.push(
			{ pathname: "/lesson-plans/lessons/[id]", params: { id: lesson.id } },
			{ withAnchor: true },
		);
	const openActivity = (activity: Activity) =>
		router.push(
			{
				pathname: "/lesson-plans/activities/[id]",
				params: { id: activity.id },
			},
			{ withAnchor: true },
		);

	return (
		// O "+" flutua sobre a tela inteira, e não dentro da margem do conteúdo.
		<View className="flex-1">
			<Screen
				scrollable={false}
				header={
					<CurvedHeader
						title={localShortWeekdayDayAndMonth(day)}
						onBackPress={goBack}
					/>
				}
			>
				<View className="flex-1 gap-three pt-four">
					<QueryStateView
						state={state}
						loadingLabel="Carregando compromissos do dia"
						skeleton={
							<>
								<Skeleton shape="line" />
								<Skeleton />
								<Skeleton shape="line" />
								<Skeleton />
							</>
						}
					>
						<SectionList
							testID={DAY_LIST_TEST_ID}
							sections={sections}
							keyExtractor={(item) =>
								item.kind === "lesson" ? item.lesson.id : item.activity.id
							}
							stickySectionHeadersEnabled={false}
							showsVerticalScrollIndicator={false}
							contentContainerClassName="gap-three pb-four"
							refreshing={isRefreshing}
							onRefresh={refresh}
							ListFooterComponent={<FloatingActionButtonSpacer />}
							renderSectionHeader={({ section }) => (
								<View className="pt-two">
									<SectionTitle title={section.title} />
								</View>
							)}
							renderSectionFooter={({ section }) =>
								section.data.length === 0 ? (
									<EmptyState message={section.emptyMessage} />
								) : null
							}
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
			<CreateShortcutButton
				onNewLesson={shortcuts.openNewLesson}
				onNewActivity={shortcuts.openNewActivity}
			/>
		</View>
	);
}
