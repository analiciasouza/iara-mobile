import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Colors, type ColorToken, TextStyles } from "@/constants/theme";

// `neutral` é a ação secundária em cinza, como "Agora Não (Lembrar mais tarde)".
export type TextLinkTone = "link" | "error" | "neutral";

type TextLinkProps = {
	label: string;
	// Nome lido pelo leitor de tela quando o texto sozinho não diz o destino. Sem ele, vale o
	// próprio rótulo.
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

const LAYOUT_CLASS = "min-h-touch flex-row items-center gap-one";
const HUG_TEXT_CLASS = "self-start";
const FILL_WIDTH_CLASS = "justify-center self-stretch";

type TextLinkContentProps = {
	label: string;
	tone?: TextLinkTone;
	icon?: LucideIcon;
};

function TextLinkContent({
	label,
	tone = "link",
	icon: Icon,
}: TextLinkContentProps) {
	return (
		<>
			{Icon ? <Icon size={ICON_SIZE} color={Colors[TONE_COLOR[tone]]} /> : null}
			<Text className={`font-sans-medium text-label ${TONE_LABEL_CLASS[tone]}`}>
				{label}
			</Text>
		</>
	);
}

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
	icon,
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
			className={`${LAYOUT_CLASS} ${centered ? FILL_WIDTH_CLASS : HUG_TEXT_CLASS}`}
		>
			<TextLinkContent label={label} tone={tone} icon={icon} />
		</Pressable>
	);
}

/**
 * Mesmo aspecto do `TextLink`, sem ser um controle: para quando o toque é do contêiner em volta,
 * que não pode ter outro elemento tocável dentro dele.
 */
export function TextLinkAffordance({ label }: { label: string }) {
	return (
		<View className={`${LAYOUT_CLASS} ${HUG_TEXT_CLASS}`}>
			<TextLinkContent label={label} />
		</View>
	);
}
