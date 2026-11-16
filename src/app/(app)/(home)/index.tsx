import { useState } from "react";
import { FlatList, useWindowDimensions, View } from "react-native";

import { useCurrentUser } from "@/api/auth";
import { useLessonPlans } from "@/api/lesson-plans";
import { useNotifications } from "@/api/notifications";
import { useDailySummary } from "@/api/reports";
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
import { useIsOnline } from "@/hooks/use-is-online";
import { useOpenInAnotherTab } from "@/hooks/use-open-in-another-tab";
import {
	type QueryScreenState,
	useQueryScreenState,
} from "@/hooks/use-query-screen-state";
import { useRemindersPrompt } from "@/hooks/use-reminders-prompt";
import { apiErrorMessage } from "@/lib/api-error-message";
import { localToday, toUtcWindow } from "@/lib/dates";
import { firstName, nameInitials } from "@/lib/person-name";
import { coverUrlOf } from "@/lib/wellbeing-media";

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
	// Tudo o que o Início abre fica em outra aba: Planos de Aula ou Bem-Estar.
	const openInAnotherTab = useOpenInAnotherTab();
	const { width: windowWidth } = useWindowDimensions();
	const today = localToday();
	const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
	useRemindersPrompt();

	const isOnline = useIsOnline();
	const userQuery = useCurrentUser();
	const notificationsQuery = useNotifications({ enabled: isNotificationsOpen });
	const notificationsState = useQueryScreenState([notificationsQuery]);

	// Planos criados hoje, aulas de hoje sem as canceladas e atividades de hoje: quem conta é o
	// backend, na janela do dia local.
	const summaryQuery = useDailySummary(toUtcWindow(today, today));
	const countersState = useQueryScreenState([summaryQuery]);

	const plansPageQuery = useLessonPlans();
	const recentPlansState = useQueryScreenState([plansPageQuery]);

	const categoriesQuery = useWellbeingCategories();
	const modulesQuery = useWellbeingModules();
	const wellbeingState = useQueryScreenState([categoriesQuery, modulesQuery]);

	const userName = userQuery.data?.name ?? "";
	const summary = summaryQuery.data;
	const notifications =
		notificationsQuery.data?.pages.flatMap((page) => page.results) ?? [];
	const recentPlans =
		plansPageQuery.data?.pages[0]?.results.slice(
			0,
			RECENT_LESSON_PLANS_LIMIT,
		) ?? [];
	// O backend só devolve à professora as categorias ativas; o filtro fica como defesa.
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

	const loadMoreNotifications = () => {
		// Depois de uma falha a lista não insiste sozinha: quem pede de novo é o botão do rodapé.
		const canLoad =
			isOnline &&
			notificationsQuery.hasNextPage &&
			!notificationsQuery.isFetching &&
			!notificationsQuery.isFetchNextPageError;
		if (canLoad) {
			void notificationsQuery.fetchNextPage();
		}
	};

	return (
		<Screen
			header={
				<HomeHeader
					firstName={firstName(userName)}
					initials={nameInitials(userName)}
					photoUrl={userQuery.data?.photo ?? null}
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
							{summary ? (
								<View className="flex-row gap-two">
									<CounterTile
										value={summary.lesson_plans}
										label="Planos"
										tone="counter-1"
									/>
									<CounterTile
										value={summary.lessons}
										label="Aulas"
										tone="counter-2"
									/>
									<CounterTile
										value={summary.activities}
										label="Atividades"
										tone="counter-3"
									/>
								</View>
							) : null}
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
					onPress={() => openInAnotherTab("/lesson-plans/new")}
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
											openInAnotherTab({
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
											imageUrl={coverUrlOf(module)}
											onPress={() =>
												openInAnotherTab({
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
				state={notificationsState}
				notifications={notifications}
				isLoadingMore={notificationsQuery.isFetchingNextPage}
				loadMoreError={
					notificationsQuery.isFetchNextPageError
						? apiErrorMessage(notificationsQuery.error)
						: null
				}
				onEndReached={loadMoreNotifications}
				onLoadMorePress={() => void notificationsQuery.fetchNextPage()}
				onRequestClose={() => setIsNotificationsOpen(false)}
			/>
		</Screen>
	);
}
