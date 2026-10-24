import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, useWindowDimensions, View } from "react-native";

import { useCurrentUser } from "@/api/auth";
import { useAllLessonPlans, useLessonPlans } from "@/api/lesson-plans";
import { useActivities } from "@/api/schedule";
import { useWellbeingCategories, useWellbeingModules } from "@/api/wellbeing";
import { CounterTile } from "@/components/counter-tile";
import { HomeHeader } from "@/components/home-header";
import { NotificationsModal } from "@/components/notifications-modal";
import { QueryStateView } from "@/components/query-state-view";
import { RecentLessonPlanItem } from "@/components/recent-lesson-plan-item";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OfflineNotice } from "@/components/ui/offline-notice";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { WellbeingCard } from "@/components/wellbeing-card";
import {
	type QueryScreenState,
	useQueryScreenState,
} from "@/hooks/use-query-screen-state";
import { useRemindersPrompt } from "@/hooks/use-reminders-prompt";
import { localToday, toUtcWindow } from "@/lib/dates";
import { firstName, nameInitials } from "@/lib/person-name";
import { coverImageOf } from "@/lib/wellbeing-media";
import { mockedDailyActivityCounts } from "@/mocks/home";
import { useLessonsInWindow } from "@/mocks/lessons";
import { useNotifications } from "@/mocks/notifications";

const WELLBEING_CAROUSEL_TEST_ID = "home-wellbeing-carousel";

// "Planos recentes" mostra os primeiros itens da primeira página de `GET /lesson-plans/`, na
// ordem da API (quantidade definida na Fase 9).
const RECENT_LESSON_PLANS_LIMIT = 3;

// Largura de cada card de "Cuide-se" em relação à largura da tela, para o card seguinte aparecer
// em parte e indicar que a fileira rola. Medida aproximada no PDF (p. 5), a confirmar.
const WELLBEING_CARD_WIDTH_RATIO = 0.62;

const NO_PLANS_MESSAGE =
	"Você ainda não tem planos de aula. Toque em “Criar Plano com IARA” para começar.";
const NO_MODULES_MESSAGE =
	"Nenhum conteúdo de bem-estar disponível no momento.";

function isCachedWhileOffline(state: QueryScreenState): boolean {
	return state.kind === "ready" && state.isOffline;
}

export default function HomeScreen() {
	const router = useRouter();
	const { width: windowWidth } = useWindowDimensions();
	const today = localToday();
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	useRemindersPrompt();

	const userQuery = useCurrentUser();
	const notifications = useNotifications().data;

	// TODO: os contadores são contados no app sobre as listas que já são buscadas (`TODO.md` 1.2 e
	// 2.1); o ideal é um endpoint de resumo do dia.
	const allPlansQuery = useAllLessonPlans();
	const todayLessonsQuery = useLessonsInWindow(toUtcWindow(today, today));
	const activitiesQuery = useActivities();
	const countersState = useQueryScreenState([
		allPlansQuery,
		todayLessonsQuery,
		activitiesQuery,
	]);

	const plansPageQuery = useLessonPlans();
	const recentPlansState = useQueryScreenState([plansPageQuery]);

	const categoriesQuery = useWellbeingCategories();
	const modulesQuery = useWellbeingModules();
	const wellbeingState = useQueryScreenState([categoriesQuery, modulesQuery]);

	const userName = userQuery.data?.name ?? "";
	const counts = mockedDailyActivityCounts(
		{
			plans: allPlansQuery.data ?? [],
			todayLessons: todayLessonsQuery.data ?? [],
			activities: activitiesQuery.data ?? [],
		},
		today,
	);
	const recentPlans =
		plansPageQuery.data?.pages[0]?.results.slice(
			0,
			RECENT_LESSON_PLANS_LIMIT,
		) ?? [];
	// O backend devolve também as categorias desativadas; o app só mostra as ativas.
	const categoryNameById = new Map(
		(categoriesQuery.data ?? [])
			.filter(({ is_active }) => is_active)
			.map(({ id, name }) => [id, name]),
	);
	const modules = modulesQuery.data ?? [];
	// Um aviso só, acima de todos os blocos, quando algum deles mostra o que veio do cache.
	const isShowingCachedContent = [
		countersState,
		recentPlansState,
		wellbeingState,
	].some(isCachedWhileOffline);

	return (
		<Screen
			header={
				<HomeHeader
					firstName={firstName(userName)}
					initials={nameInitials(userName)}
					onNotificationsPress={() => setIsNotificationsOpen(true)}
				>
					{/* Erro e carregando ganham fundo claro: o texto escuro deles some sobre o verde. */}
					<View
						className={
							countersState.kind === "ready"
								? ""
								: "rounded-card bg-background px-three"
						}
					>
						<QueryStateView
							state={countersState}
							loadingLabel="Carregando atividade do dia"
							showOfflineNotice={false}
							skeleton={<Skeleton shape="line" />}
						>
							<View className="flex-row gap-two">
								<CounterTile
									value={counts.plans}
									label="Planos"
									tone="counter-1"
								/>
								<CounterTile
									value={counts.lessons}
									label="Aulas"
									tone="counter-2"
								/>
								<CounterTile
									value={counts.activities}
									label="Atividades"
									tone="counter-3"
								/>
							</View>
						</QueryStateView>
					</View>
				</HomeHeader>
			}
		>
			<View className="gap-four py-four">
				{isShowingCachedContent ? <OfflineNotice /> : null}
				{/* TODO: no design o botão é `primary-dark`, com o ícone de brilho da IARA; o `Button`
				não tem ícone nem essa cor, como em Planos de Aula. */}
				<Button
					label="Criar Plano com IARA"
					onPress={() => router.push("/lesson-plans/new")}
				/>
				<View className="gap-three">
					<SectionTitle title="Planos recentes" />
					<QueryStateView
						state={recentPlansState}
						loadingLabel="Carregando planos recentes"
						showOfflineNotice={false}
						skeleton={
							<>
								<Skeleton />
								<Skeleton />
								<Skeleton />
							</>
						}
					>
						{recentPlans.length === 0 ? (
							<EmptyState message={NO_PLANS_MESSAGE} />
						) : (
							<View className="gap-two">
								{recentPlans.map((plan) => (
									<RecentLessonPlanItem
										key={plan.id}
										title={plan.title}
										subject={plan.subject}
										grade={plan.grade}
										onPress={() =>
											router.push({
												pathname: "/lesson-plans/[id]",
												params: { id: plan.id },
											})
										}
									/>
								))}
							</View>
						)}
					</QueryStateView>
				</View>
				<View className="gap-three">
					<SectionTitle title="Cuide-se" />
					<QueryStateView
						state={wellbeingState}
						loadingLabel="Carregando conteúdos de bem-estar"
						showOfflineNotice={false}
						skeleton={<Skeleton />}
					>
						{modules.length === 0 ? (
							<EmptyState message={NO_MODULES_MESSAGE} />
						) : (
							<FlatList
								testID={WELLBEING_CAROUSEL_TEST_ID}
								horizontal
								data={modules}
								keyExtractor={(module) => module.id}
								showsHorizontalScrollIndicator={false}
								// A fileira vai de uma borda à outra da tela, como no design; o primeiro card
								// continua alinhado à margem do conteúdo.
								className="-mx-five"
								contentContainerClassName="gap-three px-five"
								renderItem={({ item: module }) => (
									<View
										style={{ width: windowWidth * WELLBEING_CARD_WIDTH_RATIO }}
									>
										<WellbeingCard
											title={module.title}
											categoryName={
												categoryNameById.get(module.category) ?? null
											}
											summary={module.summary}
											imageUrl={coverImageOf(module)?.file ?? null}
											onPress={() =>
												router.push({
													pathname: "/wellbeing/[id]",
													params: { id: module.id },
												})
											}
										/>
									</View>
								)}
							/>
						)}
					</QueryStateView>
				</View>
			</View>
			<NotificationsModal
				visible={isNotificationsOpen}
				notifications={notifications}
				onRequestClose={() => setIsNotificationsOpen(false)}
			/>
		</Screen>
	);
}
