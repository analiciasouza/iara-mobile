import { useRouter } from "expo-router";
import Eye from "lucide-react-native/icons/eye";
import Trash from "lucide-react-native/icons/trash";
import { useState } from "react";
import { ActivityIndicator, FlatList, View } from "react-native";

import {
	type LessonPlan,
	useDeleteLessonPlan,
	useLessonPlans,
} from "@/api/lesson-plans";
import { CurvedHeader } from "@/components/curved-header";
import { LessonPlanCard } from "@/components/lesson-plan-card";
import { LessonPlanFilters } from "@/components/lesson-plan-filters";
import { LessonPlansIntro } from "@/components/lesson-plans-intro";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert, type FormAlertTone } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Colors } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { apiErrorMessage } from "@/lib/api-error-message";
import {
	mockedFileCount,
	mockedFilterLessonPlans,
	mockedProgressPercent,
	mockedSubjectFilters,
} from "@/mocks/lesson-plans";

const LESSON_PLANS_LIST_TEST_ID = "lesson-plans-list";

const SCREEN_TITLE = "Planos de Aula";
const NO_PLANS_MESSAGE =
	"Você ainda não tem planos de aula. Toque em “Criar Plano com IARA” para começar.";
const NO_PLANS_IN_FILTER_MESSAGE =
	"Nenhum plano de aula encontrado com esse filtro.";
const PLAN_DELETED_MESSAGE = "Plano de aula excluído.";
const DELETE_CONFIRMATION_TITLE = "Excluir este plano de aula?";
const LOADING_MORE_LABEL = "Carregando mais planos de aula";

// Fração da altura da lista que ainda falta rolar quando a página seguinte é pedida.
const NEXT_PAGE_THRESHOLD = 0.5;

type DeletionFeedback = {
	tone: FormAlertTone;
	message: string;
};

export default function LessonPlansScreen() {
	const router = useRouter();
	const goBack = useGoBack("/");
	const isOnline = useIsOnline();
	const plansQuery = useLessonPlans();
	const deletePlan = useDeleteLessonPlan();
	const canWrite = useCanWrite();
	const state = useQueryScreenState([plansQuery]);
	const [selectedSubject, setSelectedSubject] = useState<string | null>(null);
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [searchText, setSearchText] = useState("");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [menuPlan, setMenuPlan] = useState<LessonPlan | null>(null);
	const [planToDelete, setPlanToDelete] = useState<LessonPlan | null>(null);
	const [deletionFeedback, setDeletionFeedback] =
		useState<DeletionFeedback | null>(null);

	const pages = plansQuery.data?.pages ?? [];
	const plans = pages.flatMap((page) => page.results);
	const totalPlanCount = pages[0]?.count ?? 0;

	// TODO: a API não busca nem filtra por disciplina (`TODO.md` 1.3). Os chips e a busca agem
	// só sobre os planos já carregados, pelo mock.
	const subjectFilters = mockedSubjectFilters(plans);
	// Uma disciplina que saiu da lista (o último plano dela foi excluído) deixa de valer como filtro.
	const activeSubject = subjectFilters.some(
		({ subject }) => subject === selectedSubject,
	)
		? selectedSubject
		: null;
	const visiblePlans = mockedFilterLessonPlans(plans, {
		subject: activeSubject,
		searchText,
	});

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
		plansQuery.refetch().finally(() => setIsRefreshing(false));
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
		setPlanToDelete(plan);
	};

	const closeDeleteConfirmation = () => {
		// Com a exclusão a caminho, fechar o modal esconderia o andamento e o resultado.
		if (!deletePlan.isPending) {
			setPlanToDelete(null);
		}
	};

	const deleteConfirmedPlan = (plan: LessonPlan) => {
		setDeletionFeedback(null);
		deletePlan.mutate(plan.id, {
			onSuccess: () =>
				setDeletionFeedback({ tone: "success", message: PLAN_DELETED_MESSAGE }),
			onError: (error) =>
				setDeletionFeedback({
					tone: "error",
					message: apiErrorMessage(error),
				}),
			onSettled: () => setPlanToDelete(null),
		});
	};

	const intro = (
		<LessonPlansIntro
			onCreatePress={() => router.push("/lesson-plans/new")}
			onLessonsPress={() => router.push("/lesson-plans/lessons")}
			onActivitiesPress={() => router.push("/lesson-plans/activities")}
		/>
	);

	const emptyMessage =
		plans.length === 0 ? NO_PLANS_MESSAGE : NO_PLANS_IN_FILTER_MESSAGE;

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 gap-three pt-four">
				{deletionFeedback ? (
					<FormAlert
						tone={deletionFeedback.tone}
						message={deletionFeedback.message}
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
								progressPercent={mockedProgressPercent(plan.status)}
								fileCount={mockedFileCount(plan)}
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
				<ConfirmModal
					visible
					title={DELETE_CONFIRMATION_TITLE}
					message={`O plano “${planToDelete.title}” será excluído. Esta ação não pode ser desfeita.`}
					icon={Trash}
					iconColor="destructive"
					primaryAction={{
						label: "Excluir",
						variant: "destructive",
						loading: deletePlan.isPending,
						// A conexão pode cair com a confirmação já aberta.
						disabled: !canWrite,
						onPress: () => deleteConfirmedPlan(planToDelete),
					}}
					secondaryAction={{
						label: "Cancelar",
						onPress: closeDeleteConfirmation,
					}}
					onRequestClose={closeDeleteConfirmation}
				/>
			) : null}
		</Screen>
	);
}
