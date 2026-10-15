import type { ReactNode } from "react";
import { Text, View } from "react-native";

type FormSectionProps = {
	// Sem título, só o bloco: o cadastro de atividade tem um bloco único, sem nome.
	title?: string;
	// Asterisco no título: no design de aulas ele marca o bloco inteiro, e não cada campo.
	required?: boolean;
	// `false` nas telas de detalhe, em que os campos ficam direto sobre o fundo da tela.
	boxed?: boolean;
	children: ReactNode;
};

const REQUIRED_ANNOUNCEMENT = "obrigatório";

/** Bloco de formulário com título, como "Informações Básicas" e "Vincular Plano de aula". */
export function FormSection({
	title,
	required = false,
	boxed = true,
	children,
}: FormSectionProps) {
	return (
		<View className="gap-two">
			{title ? (
				<Text
					accessibilityRole="header"
					// O asterisco é visual: o leitor de tela ouve a palavra.
					accessibilityLabel={
						required ? `${title}, ${REQUIRED_ANNOUNCEMENT}` : title
					}
					className="font-sans text-body text-text"
				>
					{title}
					{required ? <Text className="text-error"> *</Text> : null}
				</Text>
			) : null}
			<View
				className={
					boxed ? "gap-three rounded-card bg-surface-form p-three" : "gap-three"
				}
			>
				{children}
			</View>
		</View>
	);
}
