import type { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { Colors, type ColorToken, Sizes } from "@/constants/theme";

type IconButtonProps = {
	icon: LucideIcon;
	// Obrigatório: sem texto visível, o rótulo é tudo o que o leitor de tela tem para anunciar.
	accessibilityLabel: string;
	onPress: () => void;
	color?: ColorToken;
	disabled?: boolean;
};

export function IconButton({
	icon: Icon,
	accessibilityLabel,
	onPress,
	color = "text",
	disabled = false,
}: IconButtonProps) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			className="min-h-touch min-w-touch items-center justify-center"
		>
			<Icon size={Sizes.icon} color={Colors[color]} />
		</Pressable>
	);
}
