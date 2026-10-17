import { ActivityIndicator, Pressable, Text } from "react-native";

import { Colors, type ColorToken } from "@/constants/theme";

export type ButtonVariant =
	| "primary"
	| "outline"
	| "destructive"
	| "destructive-outline"
	| "neutral"
	// Pílula branca sobre o cabeçalho `primary-dark`, como "Configurações" em Meu Perfil.
	| "inverse"
	| "text";

type ButtonProps = {
	label: string;
	onPress: () => void;
	variant?: ButtonVariant;
	disabled?: boolean;
	// Troca o rótulo pelo indicador de progresso e deixa de aceitar toque.
	loading?: boolean;
};

// A altura é mínima, e não fixa, para o rótulo não ser cortado com a fonte ampliada do sistema.
// TODO: o design não define o visual de pressionado nem o de desabilitado (não há token de
// opacidade ou de cor para eles); por enquanto esses estados só mudam o comportamento e o
// estado de acessibilidade.
const CONTAINER_CLASS =
	"min-h-button flex-row items-center justify-center self-stretch rounded-full px-four";

const VARIANT_CONTAINER_CLASS: Record<ButtonVariant, string> = {
	primary: "bg-primary",
	outline: "border border-primary",
	destructive: "bg-destructive",
	"destructive-outline": "border border-destructive",
	neutral: "bg-neutral",
	inverse: "bg-background",
	text: "",
};

const VARIANT_LABEL_CLASS: Record<ButtonVariant, string> = {
	primary: "text-on-primary",
	outline: "text-primary",
	destructive: "text-on-primary",
	"destructive-outline": "text-destructive",
	neutral: "text-on-primary",
	inverse: "text-primary-dark",
	text: "text-primary",
};

// O indicador recebe a cor por prop, não por classe: precisa ser a mesma do rótulo que substitui.
const VARIANT_CONTENT_COLOR: Record<ButtonVariant, ColorToken> = {
	primary: "on-primary",
	outline: "primary",
	destructive: "on-primary",
	"destructive-outline": "destructive",
	neutral: "on-primary",
	inverse: "primary-dark",
	text: "primary",
};

export function Button({
	label,
	onPress,
	variant = "primary",
	disabled = false,
	loading = false,
}: ButtonProps) {
	const isInactive = disabled || loading;

	return (
		<Pressable
			accessibilityRole="button"
			// O rótulo continua sendo o nome do botão enquanto o indicador ocupa o lugar do texto.
			accessibilityLabel={label}
			accessibilityState={{ disabled: isInactive, busy: loading }}
			disabled={isInactive}
			onPress={onPress}
			className={`${CONTAINER_CLASS} ${VARIANT_CONTAINER_CLASS[variant]}`}
		>
			{loading ? (
				<ActivityIndicator color={Colors[VARIANT_CONTENT_COLOR[variant]]} />
			) : (
				<Text
					className={`text-center font-sans-semibold text-button ${VARIANT_LABEL_CLASS[variant]}`}
				>
					{label}
				</Text>
			)}
		</Pressable>
	);
}
