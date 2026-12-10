import Search from "lucide-react-native/icons/search";
import { ScrollView, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { SectionTitle } from "@/components/ui/section-title";
import { TextField } from "@/components/ui/text-field";

type SubjectFilter = {
	subject: string;
	planCount: number;
};

type LessonPlanFiltersProps = {
	// Total de planos da professora, para o chip "Todos".
	totalPlanCount: number;
	subjectFilters: readonly SubjectFilter[];
	// `null` é o chip "Todos".
	selectedSubject: string | null;
	onSelectSubject: (subject: string | null) => void;
	isSearchOpen: boolean;
	onToggleSearch: () => void;
	searchText: string;
	onChangeSearchText: (searchText: string) => void;
};

const ALL_SUBJECTS_LABEL = "Todos";

function countedLabel(label: string, planCount: number): string {
	return `${label} (${planCount})`;
}

// TODO: o design mostra a lupa, mas não o que ela abre: o campo de busca tem visual provisório.
// O chip "Todos" do design tem um ícone de grade, que o `Chip` não desenha.
/** Cabeçalho de "Meus Planos de Aula": título, busca e chips de filtro por disciplina. */
export function LessonPlanFilters({
	totalPlanCount,
	subjectFilters,
	selectedSubject,
	onSelectSubject,
	isSearchOpen,
	onToggleSearch,
	searchText,
	onChangeSearchText,
}: LessonPlanFiltersProps) {
	return (
		<View className="gap-three">
			<View className="flex-row items-center gap-three">
				<View className="flex-1 gap-one">
					<SectionTitle title="Meus Planos de Aula" />
					<Text className="font-sans text-caption text-text-muted">
						Organize, edite e acompanhe suas aulas interativas
					</Text>
				</View>
				<View className="rounded-full bg-chip-neutral">
					<IconButton
						icon={Search}
						accessibilityLabel={
							isSearchOpen ? "Fechar busca" : "Buscar plano de aula"
						}
						color="primary"
						onPress={onToggleSearch}
					/>
				</View>
			</View>
			{isSearchOpen ? (
				<TextField
					label="Buscar plano de aula"
					placeholder="Digite o título do plano"
					autoFocus
					autoCorrect={false}
					returnKeyType="search"
					value={searchText}
					onChangeText={onChangeSearchText}
				/>
			) : null}
			<ScrollView
				horizontal
				showsHorizontalScrollIndicator={false}
				contentContainerClassName="gap-two"
			>
				<Chip
					variant="filter"
					label={countedLabel(ALL_SUBJECTS_LABEL, totalPlanCount)}
					selected={selectedSubject === null}
					onPress={() => onSelectSubject(null)}
				/>
				{subjectFilters.map(({ subject, planCount }) => (
					<Chip
						key={subject}
						variant="filter"
						label={countedLabel(subject, planCount)}
						selected={selectedSubject === subject}
						onPress={() => onSelectSubject(subject)}
					/>
				))}
			</ScrollView>
		</View>
	);
}
