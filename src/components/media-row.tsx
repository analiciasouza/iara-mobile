import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

type MediaRowProps = {
	icon: LucideIcon;
	label: string;
	// Linha menor abaixo do rótulo, como o domínio de um link. Sem ela, só o rótulo.
	supportingText?: string;
	// Nome lido pelo leitor de tela, para distinguir duas mídias do mesmo tipo. Sem ele, o rótulo.
	accessibilityLabel?: string;
	// O que acontece ao tocar, quando não é óbvio pelo nome (ex.: abre no navegador).
	accessibilityHint?: string;
	onPress: () => void;
};

/** Linha de uma mídia no detalhe de bem-estar ("Vídeo – 5 min", "Material de apoio – PDF"). */
export function MediaRow({
	icon: Icon,
	label,
	supportingText,
	accessibilityLabel = label,
	accessibilityHint,
	onPress,
}: MediaRowProps) {
	return (
		<Pressable
			accessibilityRole="link"
			accessibilityLabel={accessibilityLabel}
			accessibilityHint={accessibilityHint}
			onPress={onPress}
			className="min-h-touch flex-row items-center gap-three"
		>
			<Icon size={Sizes.icon} color={Colors["primary-dark"]} />
			<View className="flex-1">
				<Text className="font-sans text-input text-primary-dark">{label}</Text>
				{supportingText ? (
					// `primary-dark`, e não `text-muted`: o cinza não chega a 4,5:1 sobre o `chip-tag`.
					<Text className="font-sans text-caption text-primary-dark">
						{supportingText}
					</Text>
				) : null}
			</View>
		</Pressable>
	);
}
