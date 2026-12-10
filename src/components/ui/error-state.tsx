import { Text, View } from "react-native";

import { useIosAnnouncement } from "@/hooks/use-ios-announcement";

import { Button } from "./button";

type ErrorStateProps = {
	// Texto pronto para a tela, em pt-BR: o de `apiErrorMessage`, nunca o da exceção.
	message: string;
	// Obrigatório: erro sem ação deixa a pessoa presa na tela.
	onRetry: () => void;
	retryLabel?: string;
	// Enquanto a nova tentativa está em andamento: o botão mostra progresso e não aceita toque.
	retrying?: boolean;
};

const DEFAULT_RETRY_LABEL = "Tentar novamente";

/** Estado de erro de uma tela ou bloco que não tem dado para mostrar. */
export function ErrorState({
	message,
	onRetry,
	retryLabel = DEFAULT_RETRY_LABEL,
	retrying = false,
}: ErrorStateProps) {
	useIosAnnouncement(message);

	return (
		<View className="gap-three py-five">
			<Text
				accessibilityRole="alert"
				accessibilityLiveRegion="polite"
				className="text-center font-sans text-body text-text"
			>
				{message}
			</Text>
			<Button label={retryLabel} loading={retrying} onPress={onRetry} />
		</View>
	);
}
