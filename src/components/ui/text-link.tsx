import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { Colors, type ColorToken, TextStyles } from "@/constants/theme";

// `neutral` é a ação secundária em cinza, como "Agora Não (Lembrar mais tarde)".
export type TextLinkTone = "link" | "error" | "neutral";

type TextLinkProps = {
	label: string;
	// Nome lido pelo leitor de tela quando o texto sozinho não diz o destino, como um
	// "Leia Mais" repetido em cada card. Sem ele, vale o próprio rótulo.
	accessibilityLabel?: string;
	onPress: () => void;
	tone?: TextLinkTone;
	// `link` leva a outra tela; `button` executa uma ação na própria tela.
	role?: "link" | "button";
	// Ícone decorativo antes do texto: o nome do controle é só o rótulo.
	icon?: LucideIcon;
	// Ocupa a largura do contêiner com o texto centralizado, como "Cancelar" de "Nova senha".
	centered?: boolean;
	disabled?: boolean;
};

const TONE_COLOR: Record<TextLinkTone, ColorToken> = {
	link: "link",
	error: "error",
	neutral: "neutral",
};

const TONE_LABEL_CLASS: Record<TextLinkTone, string> = {
	link: "text-link",
	error: "text-error",
	neutral: "text-neutral",
};

// O ícone acompanha a altura de linha do texto, e não o tamanho padrão de ícone, que ficaria
// maior que a linha.
const ICON_SIZE = TextStyles.label.lineHeight;

/**
 * Ação em forma de texto, sem caixa: os links das telas de autenticação. A altura mínima de
 * toque vale mesmo com o texto pequeno.
 */
export function TextLink({
	label,
	accessibilityLabel = label,
	onPress,
	tone = "link",
	role = "link",
	icon: Icon,
	centered = false,
	disabled = false,
}: TextLinkProps) {
	return (
		<Pressable
			accessibilityRole={role}
			accessibilityLabel={accessibilityLabel}
			accessibilityState={{ disabled }}
			disabled={disabled}
			onPress={onPress}
			className={`min-h-touch flex-row items-center gap-one ${centered ? "justify-center self-stretch" : "self-start"}`}
		>
			{Icon ? <Icon size={ICON_SIZE} color={Colors[TONE_COLOR[tone]]} /> : null}
			<Text className={`font-sans-medium text-label ${TONE_LABEL_CLASS[tone]}`}>
				{label}
			</Text>
		</Pressable>
	);
}
