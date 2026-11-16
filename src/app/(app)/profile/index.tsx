import { useRouter } from "expo-router";
import Search from "lucide-react-native/icons/search";
import { useState } from "react";
import { FlatList, Text, View } from "react-native";

import { useCurrentUser } from "@/api/auth";
import { useAllLessonPlans } from "@/api/lesson-plans";
import { CurvedHeader } from "@/components/curved-header";
import { HistoryItem } from "@/components/history-item";
import { LessonPlanDeleteModal } from "@/components/lesson-plan-delete-modal";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { IconButton } from "@/components/ui/icon-button";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { TextField } from "@/components/ui/text-field";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useLessonPlanDeletion } from "@/hooks/use-lesson-plan-deletion";
import { useOpenInAnotherTab } from "@/hooks/use-open-in-another-tab";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { nameInitials } from "@/lib/person-name";
import {
	MOCKED_HISTORY_ITEM_TYPE,
	mockedProfileHistory,
} from "@/mocks/profile";

const HISTORY_LIST_TEST_ID = "profile-history";

const SCREEN_TITLE = "Meu Perfil";
const SEARCH_LABEL = "Buscar no histórico";
const EMPTY_HISTORY_MESSAGE =
	"Seu histórico ainda está vazio. Os planos de aula que você criar aparecem aqui.";
const NO_SEARCH_RESULTS_MESSAGE = "Nenhum item do histórico com esse título.";

export default function ProfileScreen() {
	const router = useRouter();
	const openInAnotherTab = useOpenInAnotherTab();
	const goBack = useGoBack("/");
	const isOnline = useIsOnline();
	const canWrite = useCanWrite();
	const userQuery = useCurrentUser();
	// TODO: não há endpoint de histórico (`TODO.md` 1.1): a lista é a dos planos de aula.
	const plansQuery = useAllLessonPlans();
	const state = useQueryScreenState([plansQuery]);
	const deletion = useLessonPlanDeletion();
	const { planToDelete } = deletion;
	const [isSearchOpen, setIsSearchOpen] = useState(false);
	const [searchText, setSearchText] = useState("");
	const [isRefreshing, setIsRefreshing] = useState(false);

	const user = userQuery.data;
	const plans = plansQuery.data ?? [];
	const history = mockedProfileHistory(plans, searchText);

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

	return (
		<Screen
			scrollable={false}
			header={
				<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack}>
					<View className="gap-three pb-two">
						<View className="flex-row items-center gap-three">
							<Avatar
								initials={nameInitials(user?.name ?? "")}
								photoUrl={user?.photo ?? null}
							/>
							{/* Sem o usuário em cache, a linha fica só com o avatar até ele chegar. */}
							{user ? (
								<View className="flex-1 gap-half">
									<Text className="font-sans-semibold text-body text-on-primary">
										{user.name}
									</Text>
									<Text className="font-sans text-caption text-on-primary">
										{user.email}
									</Text>
								</View>
							) : null}
						</View>
						<Button
							variant="inverse"
							label="Configurações"
							onPress={() => router.push("/profile/settings")}
						/>
					</View>
				</CurvedHeader>
			}
		>
			<View className="flex-1 gap-three pt-four">
				{deletion.feedback ? (
					<FormAlert
						tone={deletion.feedback.tone}
						message={deletion.feedback.message}
					/>
				) : null}
				<View className="flex-row items-center gap-three">
					<View className="flex-1">
						<SectionTitle title="Histórico" />
					</View>
					{/* TODO: o design mostra a lupa, mas não o que ela abre: o campo de busca tem o visual
					provisório da busca de Planos de Aula. */}
					<View className="rounded-full bg-chip-neutral">
						<IconButton
							icon={Search}
							accessibilityLabel={isSearchOpen ? "Fechar busca" : SEARCH_LABEL}
							color="primary"
							onPress={toggleSearch}
						/>
					</View>
				</View>
				{isSearchOpen ? (
					<TextField
						label={SEARCH_LABEL}
						placeholder="Digite o título"
						autoFocus
						autoCorrect={false}
						returnKeyType="search"
						value={searchText}
						onChangeText={setSearchText}
					/>
				) : null}
				<QueryStateView
					state={state}
					loadingLabel="Carregando histórico"
					skeleton={
						<>
							<Skeleton />
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					<FlatList
						testID={HISTORY_LIST_TEST_ID}
						data={history}
						keyExtractor={(plan) => plan.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						ListEmptyComponent={
							<EmptyState
								message={
									plans.length === 0
										? EMPTY_HISTORY_MESSAGE
										: NO_SEARCH_RESULTS_MESSAGE
								}
							/>
						}
						renderItem={({ item: plan }) => (
							<HistoryItem
								title={plan.title}
								typeLabel={MOCKED_HISTORY_ITEM_TYPE}
								createdAt={plan.created_at}
								onViewPress={() =>
									openInAnotherTab({
										pathname: "/lesson-plans/[id]",
										params: { id: plan.id },
									})
								}
								onDeletePress={() => deletion.askToDelete(plan)}
								isDeleteDisabled={!canWrite}
							/>
						)}
					/>
				</QueryStateView>
			</View>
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
