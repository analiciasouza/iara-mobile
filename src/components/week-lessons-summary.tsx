import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";

type WeekLessonsSummaryProps = {
	// Aulas programadas na semana exibida, sem as canceladas.
	lessonCount: number;
	onDetailsPress: () => void;
};

type SummaryWords = {
	// Rótulo do bloco em destaque, abaixo do número.
	blockLabel: string;
	// O que vem depois do número no texto do resumo.
	scheduledLessons: string;
};

const SINGLE_LESSON = 1;

const SINGULAR_WORDS: SummaryWords = {
	blockLabel: "Aula",
	scheduledLessons: "aula programada",
};

const PLURAL_WORDS: SummaryWords = {
	blockLabel: "Aulas",
	scheduledLessons: "aulas programadas",
};

// TODO: no design "Ver detalhes" é uma pílula baixa com contorno e texto `primary-dark`; o
// `Button` não tem essa variante, e fica o `outline` de altura mínima até a usuária decidir.
/** Resumo do topo da Agenda: o total de aulas da semana em destaque e o atalho "Ver detalhes". */
export function WeekLessonsSummary({
	lessonCount,
	onDetailsPress,
}: WeekLessonsSummaryProps) {
	const words = lessonCount === SINGLE_LESSON ? SINGULAR_WORDS : PLURAL_WORDS;

	return (
		<View className="flex-row items-center gap-three">
			{/* O bloco repete o número do texto ao lado: fica fora do leitor de tela. */}
			<View
				accessibilityElementsHidden
				importantForAccessibility="no-hide-descendants"
				className="min-w-touch items-center justify-center rounded-card bg-info px-four py-two"
			>
				<Text className="font-sans-bold text-header-title text-on-primary">
					{lessonCount}
				</Text>
				<Text className="font-sans text-caption text-on-primary">
					{words.blockLabel}
				</Text>
			</View>
			<View className="flex-1 gap-two">
				<Text className="font-sans text-label text-text">
					{`Você possui o total de ${lessonCount} ${words.scheduledLessons} para essa semana`}
				</Text>
				<Button
					variant="outline"
					label="Ver detalhes"
					onPress={onDetailsPress}
				/>
			</View>
		</View>
	);
}
