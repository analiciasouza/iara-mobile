import { BottomTabBarHeightContext } from "expo-router/tabs";
import type { LucideIcon } from "lucide-react-native";
import { useContext } from "react";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, Sizes, Spacing } from "@/constants/theme";

type FloatingActionButtonProps = {
	icon: LucideIcon;
	// Obrigatório: sem texto visível, o rótulo é tudo o que o leitor de tela tem para anunciar.
	accessibilityLabel: string;
	onPress: () => void;
	// Para o botão que abre um menu: diz ao leitor de tela se o menu está aberto.
	expanded?: boolean;
	disabled?: boolean;
};

// Distância do botão até a borda inferior e a lateral da tela, além da área segura.
const BOTTOM_OFFSET = Spacing.four;
const SIDE_OFFSET = Spacing.five;

// TODO: o design não desenhou o botão flutuante (decisão da usuária em 15 de novembro de 2026).
// O visual é provisório: o círculo `primary` do `IconButton` `filled`, no tamanho do `Button`.
/**
 * Botão redondo, fixo no canto inferior direito da tela. Vai como último filho de um contêiner
 * que ocupa a tela inteira, por cima do conteúdo.
 */
export function FloatingActionButton({
	icon: Icon,
	accessibilityLabel,
	onPress,
	expanded,
	disabled = false,
}: FloatingActionButtonProps) {
	const { bottom: bottomInset, right: rightInset } = useSafeAreaInsets();
	// Dentro das abas, a barra já fica abaixo da tela e reserva a área segura inferior.
	const isAboveTabBar = useContext(BottomTabBarHeightContext) !== undefined;

	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled, expanded }}
			disabled={disabled}
			onPress={onPress}
			className="absolute size-button items-center justify-center rounded-full bg-primary"
			style={{
				bottom: BOTTOM_OFFSET + (isAboveTabBar ? 0 : bottomInset),
				right: SIDE_OFFSET + rightInset,
			}}
		>
			<Icon size={Sizes.icon} color={Colors["on-primary"]} />
		</Pressable>
	);
}

/**
 * Espaço no fim de uma lista do tamanho do botão flutuante: somado ao respiro inferior da lista
 * (`pb-four`, a distância do botão até a borda), o último item não fica escondido atrás dele.
 */
export function FloatingActionButtonSpacer() {
	return (
		<View
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			className="h-button"
		/>
	);
}
