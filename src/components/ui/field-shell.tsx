import { type ReactNode, useEffect } from "react";
import { AccessibilityInfo, Platform, Text, View } from "react-native";

export type FieldVariant = "outlined" | "filled";

// `outlined` é a caixa dos formulários sobre bloco `surface-form`; `filled`, a das telas de
// autenticação. A altura é mínima, e não fixa, para o texto não ser cortado com a fonte
// ampliada do sistema.
// TODO: o design não mostra a caixa em foco, com erro nem desabilitada; esses estados não
// têm visual próprio até serem desenhados.
export const FIELD_BOX_CLASS: Record<FieldVariant, string> = {
	outlined:
		"min-h-field flex-row items-center gap-two rounded-field border border-border bg-background px-three",
	filled:
		"min-h-field flex-row items-center gap-two rounded-field bg-surface-input px-three",
};

export type FieldLabelProps = {
	label: string;
	required?: boolean;
	// Mostra "(opcional)" ao lado do rótulo, como nos campos que o design marca assim.
	optional?: boolean;
	error?: string;
	// Esconde o rótulo visível quando um título acima já nomeia o grupo de campos ("Data e
	// horário"). O leitor de tela continua ouvindo o rótulo, pelo controle.
	labelHidden?: boolean;
	// Texto de apoio abaixo do controle, que explica o estado do campo (por exemplo, por que ele
	// está desabilitado).
	helperText?: string;
};

const REQUIRED_ANNOUNCEMENT = "obrigatório";
const OPTIONAL_ANNOUNCEMENT = "opcional";

/**
 * Rótulo e dica que o controle do campo entrega ao leitor de tela: o rótulo visível fica fora
 * da árvore de acessibilidade, então é o controle que diz o nome, se é obrigatório e o erro.
 */
export function fieldAccessibilityProps({
	label,
	required = false,
	optional = false,
	error,
	helperText,
}: FieldLabelProps) {
	const announcements = [
		label,
		required ? REQUIRED_ANNOUNCEMENT : null,
		optional ? OPTIONAL_ANNOUNCEMENT : null,
	].filter((announcement) => announcement !== null);

	return {
		accessibilityLabel: announcements.join(", "),
		accessibilityHint: fieldHint(error, helperText),
	};
}

const HINT_SEPARATOR = ". ";

// O texto de apoio fica fora da árvore de acessibilidade, como o rótulo: quem o lê é o controle,
// depois do erro, que é o mais urgente.
function fieldHint(error?: string, helperText?: string): string | undefined {
	if (!helperText) {
		return error;
	}
	return error ? `${error}${HINT_SEPARATOR}${helperText}` : helperText;
}

type FieldShellProps = FieldLabelProps & {
	children: ReactNode;
};

export function FieldShell({
	label,
	required = false,
	optional = false,
	error,
	labelHidden = false,
	helperText,
	children,
}: FieldShellProps) {
	// No Android quem anuncia o erro é a região viva do texto; o iOS não tem região viva e
	// precisa do anúncio explícito.
	useEffect(() => {
		if (error && Platform.OS === "ios") {
			AccessibilityInfo.announceForAccessibility(error);
		}
	}, [error]);

	return (
		<View className="gap-one">
			{labelHidden ? null : (
				<Text
					// O controle já anuncia o rótulo: deixá-lo acessível faria o leitor de tela lê-lo
					// duas vezes.
					accessible={false}
					importantForAccessibility="no"
					className="font-sans-medium text-label text-text"
				>
					{label}
					{required ? <Text className="text-error"> *</Text> : null}
					{optional ? (
						<Text className="font-sans text-text-muted"> (opcional)</Text>
					) : null}
				</Text>
			)}
			{children}
			{helperText ? (
				<Text
					accessible={false}
					importantForAccessibility="no"
					className="font-sans text-caption text-text-muted"
				>
					{helperText}
				</Text>
			) : null}
			{error ? (
				<Text
					accessibilityRole="alert"
					accessibilityLiveRegion="polite"
					className="font-sans text-caption text-error"
				>
					{error}
				</Text>
			) : null}
		</View>
	);
}
