import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

type MediaRowProps = {
	icon: LucideIcon;
	label: string;
	// Nome lido pelo leitor de tela, para distinguir duas mídias do mesmo tipo. Sem ele, o rótulo.
	accessibilityLabel?: string;
	onPress: () => void;
};

/** Linha de uma mídia no detalhe de bem-estar ("Vídeo – 5 min", "Material de apoio – PDF"). */
export function MediaRow({
	icon: Icon,
	label,
	accessibilityLabel = label,
	onPress,
}: MediaRowProps) {
	return (
		<Pressable
			accessibilityRole="link"
			accessibilityLabel={accessibilityLabel}
			onPress={onPress}
			className="min-h-touch flex-row items-center gap-three"
		>
			<Icon size={Sizes.icon} color={Colors["primary-dark"]} />
			<Text className="flex-1 font-sans text-input text-primary-dark">
				{label}
			</Text>
		</Pressable>
	);
}
