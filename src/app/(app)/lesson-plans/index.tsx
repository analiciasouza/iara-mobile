import { useRouter } from "expo-router";
import Eye from "lucide-react-native/icons/eye";
import Trash from "lucide-react-native/icons/trash";
import { useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";

import { type LessonPlan, useLessonPlans } from "@/api/lesson-plans";
import { CurvedHeader } from "@/components/curved-header";
import { LessonPlanCard } from "@/components/lesson-plan-card";
import { LessonPlanDeleteModal } from "@/components/lesson-plan-delete-modal";
import { LessonPlanFilters } from "@/components/lesson-plan-filters";
import { LessonPlansIntro } from "@/components/lesson-plans-intro";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Colors } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useLessonPlanDeletion } from "@/hooks/use-lesson-plan-deletion";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { apiErrorMessage } from "@/lib/api-error-message";
import { lessonPlanProgressPercent } from "@/lib/lesson-plan-progress";
import { isRefinedLessonPlan } from "@/lib/lesson-plan-refinement";
import { mockedSubjectFilters } from "@/mocks/lesson-plans";

const LESSON_PLANS_LIST_TEST_ID = "lesson-plans-list";

const SCREEN_TITLE = "Planos de Aula";
const NO_PLANS_MESSAGE =
	"Você ainda não tem planos de aula. Toque em “Criar Plano com IARA” para começar.";
const NO_PLANS_IN_FILTER_MESSAGE =
	"Nenhum plano de aula encontrado com esse filtro.";
const LOADING_MORE_LABEL = "Carregando mais planos de aula";

// Fração da altura da lista que ainda falta rolar quando a página seguinte é pedida.
const NEXT_PAGE_THRESHOLD = 0.5;

// Espera depois da última letra digitada antes de buscar na API: sem ela, cada letra seria uma
// requisição.
const SEARCH_DEBOUNCE_MS = 400;

export default function LessonPlansScreen() {
	const router = useRouter();
	const goBack = useGoBack("/");
	const isOnline = useIsOnline();
	// A lista sem filtro dá os chips de disciplina e o total de "Todos"; com busca ou disciplina,
	// a lista da tela é outra busca, filtrada pela API. Sem filtro, as duas são a mesma.
	const unfilteredQuery = useLessonPlans();
	const deletion = useLessonPlanDeletion();
	const { planToDelete } = deletion;
	const canWrite = useCanWrite();
	const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [searchText, setSearchText] = useState("");
	const debouncedSearchText = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [menuPlan, setMenuPlan] = useState<LessonPlan | null>(null);

	const unfilteredPages = unfilteredQuery.data?.pages ?? [];
	const unfilteredPlans = unfilteredPages.flatMap((page) => page.results);
	const totalPlanCount = unfilteredPages[0]?.count ?? 0;

	// TODO: a API não informa as disciplinas nem a contagem de cada uma (`TODO.md` 1.3): os chips
	// saem dos planos já carregados da lista sem filtro, pelo mock.
	const subjectFilters = mockedSubjectFilters(unfilteredPlans);
	// Uma disciplina que saiu da lista (o último plano dela foi excluído) deixa de valer como filtro.
	const activeSubject = subjectFilters.some(
		({ subject }) => subject === selectedSubject,
	)
		? selectedSubject
		: null;
	// Fechar a busca mostra a lista inteira na hora, sem esperar a pausa da digitação.
	const searchedTitle = isSearchOpen ? debouncedSearchText.trim() : "";
	const hasFilters = searchedTitle !== "" || activeSubject !== null;
	const plansQuery = useLessonPlans({
		search: searchedTitle,
		subject: activeSubject ?? undefined,
	});
	const state = useQueryScreenState([plansQuery]);
	const visiblePlans = (plansQuery.data?.pages ?? []).flatMap(
		(page) => page.results,
	);

	const toggleSearch = () => {
		setIsSearchOpen(!isSearchOpen);
		setSearchText("");
	};

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		// Com filtro, a lista sem filtro também é buscada de novo, para os chips acompanharem.
		const refetches = hasFilters
			? [plansQuery.refetch(), unfilteredQuery.refetch()]
			: [plansQuery.refetch()];
		Promise.all(refetches).finally(() => setIsRefreshing(false));
	};

	const loadNextPage = () => {
		// Depois de uma falha a lista não insiste sozinha: quem pede de novo é o botão do rodapé.
		const canLoad =
			isOnline &&
			plansQuery.hasNextPage &&
			!plansQuery.isFetching &&
			!plansQuery.isFetchNextPageError;
		if (canLoad) {
			void plansQuery.fetchNextPage();
		}
	};

	const openPlan = (plan: LessonPlan) => {
		setMenuPlan(null);
		router.push({ pathname: "/lesson-plans/[id]", params: { id: plan.id } });
	};

	const askToDelete = (plan: LessonPlan) => {
		setMenuPlan(null);
		deletion.askToDelete(plan);
	};

	const intro = (
		<LessonPlansIntro
			onCreatePress={() => router.push("/lesson-plans/new")}
			onLessonsPress={() => router.push("/lesson-plans/lessons")}
			onActivitiesPress={() => router.push("/lesson-plans/activities")}
		/>
	);

	const emptyMessage =
		unfilteredPlans.length === 0
			? NO_PLANS_MESSAGE
			: NO_PLANS_IN_FILTER_MESSAGE;

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 gap-three pt-four">
				{deletion.feedback ? (
					<FormAlert
						tone={deletion.feedback.tone}
						message={deletion.feedback.message}
					/>
				) : null}
				{/* O topo não depende da lista: continua na tela enquanto ela carrega ou falha. */}
				{state.kind === "ready" ? null : intro}
				<QueryStateView
					state={state}
					loadingLabel="Carregando planos de aula"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					<FlatList
						testID={LESSON_PLANS_LIST_TEST_ID}
						data={visiblePlans}
						keyExtractor={(plan) => plan.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						onEndReached={loadNextPage}
						onEndReachedThreshold={NEXT_PAGE_THRESHOLD}
						ListHeaderComponent={
							<View className="gap-four">
								{intro}
								<LessonPlanFilters
									totalPlanCount={totalPlanCount}
									subjectFilters={subjectFilters}
									selectedSubject={activeSubject}
									onSelectSubject={setSelectedSubject}
									isSearchOpen={isSearchOpen}
									onToggleSearch={toggleSearch}
									searchText={searchText}
									onChangeSearchText={setSearchText}
								/>
								{visiblePlans.length === 0 ? (
									<EmptyState message={emptyMessage} />
								) : null}
							</View>
						}
						ListFooterComponent={
							<>
								{plansQuery.isFetchingNextPage ? (
									<ActivityIndicator
										accessible
										accessibilityRole="progressbar"
										accessibilityLabel={LOADING_MORE_LABEL}
										color={Colors.primary}
									/>
								) : null}
								{plansQuery.isFetchNextPageError ? (
									<View className="gap-two">
										<FormAlert message={apiErrorMessage(plansQuery.error)} />
										<Button
											variant="text"
											label="Carregar mais planos"
											onPress={() => void plansQuery.fetchNextPage()}
										/>
									</View>
								) : null}
							</>
						}
						renderItem={({ item: plan }) => (
							<LessonPlanCard
								title={plan.title}
								subject={plan.subject}
								grade={plan.grade}
								status={plan.status}
								progressPercent={lessonPlanProgressPercent(plan.status)}
								isRefined={isRefinedLessonPlan(plan)}
								onMenuPress={() => setMenuPlan(plan)}
							/>
						)}
					/>
				</QueryStateView>
			</View>
			{menuPlan ? (
				<ActionMenu
					visible
					title={menuPlan.title}
					items={[
						{
							label: "Ver plano",
							icon: Eye,
							onPress: () => openPlan(menuPlan),
						},
						{
							label: "Excluir",
							icon: Trash,
							onPress: () => askToDelete(menuPlan),
							disabled: !canWrite,
						},
					]}
					onRequestClose={() => setMenuPlan(null)}
				/>
			) : null}
			{planToDelete ? (
				<LessonPlanDeleteModal
					plan={planToDelete}
					isDeleting={deletion.isDeleting}
					canDelete={canWrite}
					onConfirm={() => deletion.confirmDeletion(planToDelete)}
					onCancel={deletion.cancelDeletion}
				/>
			) : null}
		</Screen>
	);
}
