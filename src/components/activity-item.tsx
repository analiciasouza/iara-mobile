import ChevronRight from "lucide-react-native/icons/chevron-right";
import Circle from "lucide-react-native/icons/circle";
import CircleCheck from "lucide-react-native/icons/circle-check";
import Clock from "lucide-react-native/icons/clock";
import FileText from "lucide-react-native/icons/file-text";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes, TextStyles } from "@/constants/theme";
import { relativeShortDateTime } from "@/lib/dates";

type ActivityItemProps = {
	title: string;
	// Disciplina e turma da aula vinculada, ou "Avulsa": a tela monta o texto.
	lessonText: string;
	// Instante UTC da API: o item o mostra no fuso local, por `src/lib/dates.ts`.
	startsAt: string;
	isDone: boolean;
	onPress: () => void;
};

const DONE_LABEL = "Concluída";
const NOT_DONE_LABEL = "Não concluída";

// O ícone do relógio acompanha a altura de linha do texto ao lado, e não o tamanho padrão.
const CLOCK_ICON_SIZE = TextStyles.caption.lineHeight;

// TODO: no design cada atividade tem um ícone próprio (livro, calculadora, caderno, pessoas), sem
// origem na API: todo item usa o mesmo. O marcador de concluída é o mesmo círculo com visto nos
// dois estados, mudando só a cor; aqui a não concluída tem o círculo vazio, para o estado não
// depender só de cor.
/** Item de "Minhas atividades": ícone, título, aula e turma, horário, marcador de concluída e seta. */
export function ActivityItem({
	title,
	lessonText,
	startsAt,
	isDone,
	onPress,
}: ActivityItemProps) {
	const when = relativeShortDateTime(startsAt);
	const statusLabel = isDone ? DONE_LABEL : NOT_DONE_LABEL;
	const StatusIcon = isDone ? CircleCheck : Circle;

	return (
		<Pressable
			accessibilityRole="link"
			// O item inteiro é um controle só: o nome reúne tudo o que ele mostra.
			accessibilityLabel={[title, lessonText, when, statusLabel].join(", ")}
			onPress={onPress}
			className="flex-row items-center gap-three rounded-card bg-surface-form p-three"
		>
			<View className="size-touch items-center justify-center rounded-field bg-chip-tag">
				<FileText size={Sizes.icon} color={Colors["primary-dark"]} />
			</View>
			<View className="flex-1 gap-half">
				<Text className="font-sans-semibold text-label text-primary-dark">
					{title}
				</Text>
				<Text className="font-sans text-caption text-text">{lessonText}</Text>
				<View className="flex-row items-center gap-one">
					<Clock size={CLOCK_ICON_SIZE} color={Colors.text} />
					<Text className="shrink font-sans text-caption text-text">
						{when}
					</Text>
				</View>
			</View>
			<StatusIcon
				size={Sizes.icon}
				color={isDone ? Colors.primary : Colors["text-muted"]}
			/>
			<ChevronRight size={Sizes.icon} color={Colors.text} />
		</Pressable>
	);
}
