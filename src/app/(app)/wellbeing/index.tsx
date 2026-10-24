import { useRouter } from "expo-router";
import { useState } from "react";
import { FlatList, ScrollView, Text, View } from "react-native";

import {
	useWellbeingCategories,
	useWellbeingModules,
	type WellbeingModule,
} from "@/api/wellbeing";
import { CurvedHeader } from "@/components/curved-header";
import { FeaturedWellbeingCard } from "@/components/featured-wellbeing-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Chip } from "@/components/ui/chip";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { WellbeingCard } from "@/components/wellbeing-card";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import {
	useQueryScreenState,
	withoutOfflinePlaceholder,
} from "@/hooks/use-query-screen-state";
import { coverImageOf, firstMediaOfKind } from "@/lib/wellbeing-media";
import { mockedVideoDurationLabel } from "@/mocks/wellbeing-media";

const WELLBEING_LIST_TEST_ID = "wellbeing-list";

const SCREEN_TITLE = "Bem-Estar";
const ALL_CATEGORIES_LABEL = "Todos";
const NO_MODULES_MESSAGE =
	"Nenhum conteúdo de bem-estar disponível no momento.";
const NO_MODULES_IN_CATEGORY_MESSAGE = "Nenhum conteúdo nesta categoria.";

function featuredVideoDurationLabel(module: WellbeingModule): string | null {
	const video = firstMediaOfKind(module, "VIDEO");
	return video ? mockedVideoDurationLabel(video) : null;
}

export default function WellbeingScreen() {
	const router = useRouter();
	const goBack = useGoBack("/");
	const isOnline = useIsOnline();
	const categoriesQuery = useWellbeingCategories();
	const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
		null,
	);
	const [isRefreshing, setIsRefreshing] = useState(false);

	// O backend só devolve à professora as categorias ativas; o filtro fica como defesa, para uma
	// categoria desativada nunca virar chip.
	const categories = (categoriesQuery.data ?? []).filter(
		({ is_active }) => is_active,
	);
	const categoryNameById = new Map(
		categories.map(({ id, name }) => [id, name]),
	);
	// Uma categoria desativada depois de selecionada deixa de valer como filtro.
	const activeCategoryId =
		selectedCategoryId !== null && categoryNameById.has(selectedCategoryId)
			? selectedCategoryId
			: null;

	// O destaque é o primeiro módulo de "Todos", na ordem da API (decisão da usuária de 21 de
	// outubro de 2026), qualquer que seja o chip. A categoria vai à API, e a lista do chip anterior
	// fica na tela até a nova chegar. Em "Todos", as duas buscas são a mesma.
	const allModulesQuery = useWellbeingModules();
	const categoryModulesQuery = useWellbeingModules(activeCategoryId);
	const state = useQueryScreenState([
		categoriesQuery,
		allModulesQuery,
		withoutOfflinePlaceholder(categoryModulesQuery, isOnline),
	]);

	const featuredModule = allModulesQuery.data?.[0];
	const categoryModules = categoryModulesQuery.data ?? [];
	// O destaque só aparece no chip que o traz, e não se repete nos cards.
	const visibleFeaturedModule =
		categoryModules.find((module) => module.id === featuredModule?.id) ?? null;
	const visibleModules = categoryModules.filter(
		(module) => module.id !== featuredModule?.id,
	);
	const hasNothingToShow =
		visibleFeaturedModule === null && visibleModules.length === 0;
	// Com o chip sem dado (sem rede e sem cache), os chips ficam acima do estado da busca: sem
	// eles, não haveria como voltar a uma categoria já carregada.
	const isCategoryHeaderOutsideList =
		activeCategoryId !== null && state.kind !== "ready";

	const openModule = (module: WellbeingModule) => {
		router.push({ pathname: "/wellbeing/[id]", params: { id: module.id } });
	};

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		// Em "Todos" as duas buscas de módulos são a mesma: pedir duas vezes cancelaria a primeira.
		Promise.all([
			categoriesQuery.refetch(),
			allModulesQuery.refetch(),
			activeCategoryId === null ? null : categoryModulesQuery.refetch(),
		]).finally(() => setIsRefreshing(false));
	};

	const categoryHeader = (
		<View className="gap-three">
			<SectionTitle title="Categorias" />
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerClassName="gap-two"
			>
				<Chip
					variant="filter"
					label={ALL_CATEGORIES_LABEL}
					selected={activeCategoryId === null}
					onPress={() => setSelectedCategoryId(null)}
				/>
				{categories.map((category) => (
					<Chip
						key={category.id}
						variant="filter"
						label={category.name}
						selected={activeCategoryId === category.id}
						onPress={() => setSelectedCategoryId(category.id)}
					/>
				))}
			</ScrollView>
		</View>
	);

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 gap-three pt-four">
				{isCategoryHeaderOutsideList ? categoryHeader : null}
				<QueryStateView
					state={state}
					loadingLabel="Carregando conteúdos de bem-estar"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					<FlatList
						testID={WELLBEING_LIST_TEST_ID}
						data={visibleModules}
						keyExtractor={(module) => module.id}
						showsVerticalScrollIndicator={false}
						contentContainerClassName="gap-three pb-four"
						refreshing={isRefreshing}
						onRefresh={refresh}
						ListHeaderComponent={
							<View className="gap-three">
								{categoryHeader}
								<Text className="font-sans-semibold text-text text-title">
									Cuidar de você também é parte do ensino.
								</Text>
								{visibleFeaturedModule ? (
									<FeaturedWellbeingCard
										title={visibleFeaturedModule.title}
										categoryName={
											categoryNameById.get(visibleFeaturedModule.category) ??
											null
										}
										videoDurationLabel={featuredVideoDurationLabel(
											visibleFeaturedModule,
										)}
										imageUrl={coverImageOf(visibleFeaturedModule)?.file ?? null}
										onPress={() => openModule(visibleFeaturedModule)}
									/>
								) : null}
								{visibleModules.length > 0 ? (
									<SectionTitle title="Tópicos de saúde mental" />
								) : null}
								{hasNothingToShow ? (
									<EmptyState
										message={
											featuredModule
												? NO_MODULES_IN_CATEGORY_MESSAGE
												: NO_MODULES_MESSAGE
										}
									/>
								) : null}
							</View>
						}
						renderItem={({ item: module }) => (
							<WellbeingCard
								title={module.title}
								categoryName={categoryNameById.get(module.category) ?? null}
								summary={module.summary}
								imageUrl={coverImageOf(module)?.file ?? null}
								onPress={() => openModule(module)}
							/>
						)}
					/>
				</QueryStateView>
			</View>
		</Screen>
	);
}
