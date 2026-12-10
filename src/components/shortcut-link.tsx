import ArrowRight from "lucide-react-native/icons/arrow-right";
import { Pressable, Text } from "react-native";

import { Colors, TextStyles } from "@/constants/theme";

export type ShortcutLinkTone = "primary" | "accent";

type ShortcutLinkProps = {
	label: string;
	tone?: ShortcutLinkTone;
	onPress: () => void;
};

const TONE_CLASS: Record<ShortcutLinkTone, string> = {
	primary: "bg-primary",
	accent: "bg-accent",
};

// O ícone acompanha a altura de linha do texto, e não o tamanho padrão de ícone.
const ICON_SIZE = TextStyles.label.lineHeight;

// TODO: branco sobre `accent` dá 3,00:1, abaixo de 4,5:1 para texto (`tokens.md`, Contraste). É
// o par do design para "Minhas atividades" e fica assim até a usuária decidir.
/** Atalho em pílula, com seta, para outra tela da mesma aba ("Minhas aulas"). */
export function ShortcutLink({
	label,
	tone = "primary",
	onPress,
}: ShortcutLinkProps) {
	return (
		<Pressable
			accessibilityRole="link"
			accessibilityLabel={label}
			onPress={onPress}
			className={`min-h-touch flex-1 flex-row items-center justify-center gap-two rounded-full px-three ${TONE_CLASS[tone]}`}
		>
			<Text className="shrink font-sans-medium text-label text-on-primary">
				{label}
			</Text>
			<ArrowRight size={ICON_SIZE} color={Colors["on-primary"]} />
		</Pressable>
	);
}
