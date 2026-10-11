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
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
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
	const modulesQuery = useWellbeingModules();
	const state = useQueryScreenState([categoriesQuery, modulesQuery]);
	const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(
		null,
	);
	const [isRefreshing, setIsRefreshing] = useState(false);

	// O backend devolve também as categorias desativadas; o app só mostra as ativas.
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

	// TODO: a API não marca o conteúdo em destaque nem filtra por categoria (`TODO.md` 1.6). Por
	// decisão da usuária em 10 de outubro de 2026, o destaque é o primeiro módulo na ordem da
	// API, sem repetir nos cards, e o filtro é feito aqui, sobre a lista inteira.
	const [featuredModule, ...otherModules] = modulesQuery.data ?? [];
	const isInSelectedCategory = (module: WellbeingModule) =>
		activeCategoryId === null || module.category === activeCategoryId;
	const visibleFeaturedModule =
		featuredModule && isInSelectedCategory(featuredModule)
			? featuredModule
			: null;
	const visibleModules = otherModules.filter(isInSelectedCategory);
	const hasNothingToShow =
		visibleFeaturedModule === null && visibleModules.length === 0;

	const openModule = (module: WellbeingModule) => {
		router.push({ pathname: "/wellbeing/[id]", params: { id: module.id } });
	};

	const refresh = () => {
		// Sem rede a busca fica pausada e nunca termina: o indicador ficaria girando para sempre.
		if (!isOnline) {
			return;
		}
		setIsRefreshing(true);
		Promise.all([categoriesQuery.refetch(), modulesQuery.refetch()]).finally(
			() => setIsRefreshing(false),
		);
	};

	return (
		<Screen
			scrollable={false}
			header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}
		>
			<View className="flex-1 gap-three pt-four">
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
