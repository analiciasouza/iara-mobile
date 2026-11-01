import ChevronRight from "lucide-react-native/icons/chevron-right";
import NotebookText from "lucide-react-native/icons/notebook-text";
import { Pressable, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { Colors, Sizes } from "@/constants/theme";
import { REFINED_VERSION_LABEL } from "@/lib/lesson-plan-refinement";

type RecentLessonPlanItemProps = {
	title: string;
	subject: string;
	grade: string;
	// O plano e a versão refinada dele têm o mesmo título: é a etiqueta que os separa.
	isRefined?: boolean;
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
	isRefined = false,
	onPress,
}: RecentLessonPlanItemProps) {
	const subjectAndGrade = `${subject} • ${grade}`;
	const summary = `${title}, ${subjectAndGrade}`;

	return (
		<Pressable
			accessibilityRole="link"
			// O item inteiro é um controle só: o nome reúne tudo o que ele mostra.
			accessibilityLabel={
				isRefined ? `${summary}, ${REFINED_VERSION_LABEL}` : summary
			}
			onPress={onPress}
			className="min-h-touch flex-row items-center gap-three rounded-card bg-surface-form p-three"
		>
			<View className="rounded-full bg-chip-neutral p-two">
				<NotebookText size={Sizes.icon} color={Colors["primary-dark"]} />
			</View>
			<View className="flex-1 gap-half">
				<Text
					numberOfLines={2}
					className="font-sans-medium text-label text-text"
				>
					{title}
				</Text>
				<Text className="font-sans text-input text-text-muted">
					{subjectAndGrade}
				</Text>
				{isRefined ? (
					<Chip variant="tag" label={REFINED_VERSION_LABEL} />
				) : null}
			</View>
			<ChevronRight size={Sizes.icon} color={Colors.text} />
		</Pressable>
	);
}
