import { Text } from "react-native";

import { useIosAnnouncement } from "@/hooks/use-ios-announcement";

export type FormAlertTone = "error" | "success";

type FormAlertProps = {
	// Texto pronto para a tela, em pt-BR: nunca o `code` nem o texto da exceção.
	message: string;
	tone?: FormAlertTone;
};

// TODO: o design não desenhou o alerta de formulário (credencial inválida, senha alterada). O
// visual é provisório: só texto, na cor `error` ou `primary-dark`. A diferença entre os dois
// tons está no texto da mensagem, não só na cor.
const TONE_CLASS: Record<FormAlertTone, string> = {
	error: "text-error",
	success: "text-primary-dark",
};

/** Mensagem sobre o formulário inteiro, anunciada ao leitor de tela quando aparece. */
export function FormAlert({ message, tone = "error" }: FormAlertProps) {
	useIosAnnouncement(message);

	return (
		<Text
			accessibilityRole="alert"
			accessibilityLiveRegion="polite"
			className={`font-sans text-label ${TONE_CLASS[tone]}`}
		>
			{message}
		</Text>
	);
}
