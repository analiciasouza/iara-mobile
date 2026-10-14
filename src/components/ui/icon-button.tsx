import type { LucideIcon } from "lucide-react-native";
import { Pressable } from "react-native";

import { Colors, type ColorToken, Sizes } from "@/constants/theme";

export type IconButtonVariant = "plain" | "filled";

type IconButtonProps = {
	icon: LucideIcon;
	// Obrigatório: sem texto visível, o rótulo é tudo o que o leitor de tela tem para anunciar.
	accessibilityLabel: string;
	onPress: () => void;
	// `plain` é só o ícone; `filled`, o círculo `primary` do "+" e do lápis das telas de aula.
	variant?: IconButtonVariant;
	// Sem esta prop, a cor é a do estilo: `text` no `plain` e `on-primary` no `filled`.
	color?: ColorToken;
	disabled?: boolean;
};

const VARIANT_CONTAINER_CLASS: Record<IconButtonVariant, string> = {
	plain: "min-h-touch min-w-touch",
	filled: "size-touch rounded-full bg-primary",
};

const VARIANT_ICON_COLOR: Record<IconButtonVariant, ColorToken> = {
	plain: "text",
	filled: "on-primary",
};

export function IconButton({
	icon: Icon,
	accessibilityLabel,
	onPress,
	variant = "plain",
	color = VARIANT_ICON_COLOR[variant],
	disabled = false,
}: IconButtonProps) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			className={`items-center justify-center ${VARIANT_CONTAINER_CLASS[variant]}`}
		>
			<Icon size={Sizes.icon} color={Colors[color]} />
		</Pressable>
	);
}
