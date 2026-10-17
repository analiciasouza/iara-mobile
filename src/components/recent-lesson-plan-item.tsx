import ChevronRight from "lucide-react-native/icons/chevron-right";
import NotebookText from "lucide-react-native/icons/notebook-text";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

type RecentLessonPlanItemProps = {
	title: string;
	subject: string;
	grade: string;
	onPress: () => void;
};

// TODO: no design cada item tem um ícone e um círculo de cor próprios, sem origem na API e sem
// token de cor (`tokens.md`, "Cores sem token"), e o cartão tem sombra, também sem token. Até isso
// ser definido, todo item usa o mesmo ícone sobre `chip-neutral`, como o `LessonPlanCard`, sobre
// o fundo `surface-form`.
/** Item de "Planos recentes" do Início: ícone, título, "disciplina • turma" e seta para o plano. */
export function RecentLessonPlanItem({
	title,
	subject,
	grade,
	onPress,
}: RecentLessonPlanItemProps) {
	const subjectAndGrade = `${subject} • ${grade}`;

	return (
		<Pressable
			accessibilityRole="link"
			// O item inteiro é um controle só: o nome reúne tudo o que ele mostra.
			accessibilityLabel={`${title}, ${subjectAndGrade}`}
			onPress={onPress}
			className="min-h-touch flex-row items-center gap-three rounded-card bg-surface-form p-three"
		>
			<View className="rounded-full bg-chip-neutral p-two">
				<NotebookText size={Sizes.icon} color={Colors["primary-dark"]} />
			</View>
			<View className="flex-1">
				<Text
					numberOfLines={2}
					className="font-sans-medium text-label text-text"
				>
					{title}
				</Text>
				<Text className="font-sans text-input text-text-muted">
					{subjectAndGrade}
				</Text>
			</View>
			<ChevronRight size={Sizes.icon} color={Colors.text} />
		</Pressable>
	);
}
