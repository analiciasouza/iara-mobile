import { ActivityIndicator, Text, View } from "react-native";

import type { LessonPlanStatus } from "@/api/lesson-plans";
import { Button } from "@/components/ui/button";
import { Colors } from "@/constants/theme";
import { useIosAnnouncement } from "@/hooks/use-ios-announcement";

type LessonPlanGenerationStatusProps = {
	// O plano concluído não passa por aqui: a tela mostra o conteúdo dele.
	status: Exclude<LessonPlanStatus, "COMPLETED">;
	// `error_message` do plano que falhou.
	errorMessage: string;
	// O app parou de consultar o status sozinho (cerca de 3 minutos de espera).
	isTakingTooLong: boolean;
	onReload: () => void;
	isReloading: boolean;
	onRetry: () => void;
	isRetrying: boolean;
	// A nova tentativa grava no servidor: sem conexão, o botão fica desabilitado.
	isRetryDisabled?: boolean;
	// `false` no plano que nenhuma nova tentativa resolve: sem o botão, fica só a mensagem.
	canRetry?: boolean;
};

export const GENERATING_MESSAGE = "A IARA está preparando seu plano de aula.";
const GENERATING_DETAIL =
	"Isso pode levar alguns instantes. Esta tela é atualizada sozinha.";
export const TAKING_TOO_LONG_MESSAGE = "Está demorando mais que o normal";
const TAKING_TOO_LONG_DETAIL =
	"Seu plano continua sendo preparado. Toque em Atualizar para conferir se ele já ficou pronto.";
export const FAILED_FALLBACK_MESSAGE =
	"Não foi possível gerar seu plano de aula. Tente novamente.";
export const FAILED_WITHOUT_RETRY_FALLBACK_MESSAGE =
	"Não foi possível gerar esta versão do plano de aula.";

const BLOCK_CLASS = "gap-three rounded-card bg-surface-form p-three";
const MESSAGE_CLASS = "font-sans-medium text-label text-text";
const DETAIL_CLASS = "font-sans text-input text-text";

// TODO: a tela de detalhe do plano não foi desenhada (`TODO.md` 2.6): os três estados abaixo têm
// visual provisório, e os textos de apoio são do app.
/**
 * Situação de um plano que ainda não está pronto: em geração, demorando além do esperado (com
 * recarga manual) ou com falha (com nova tentativa, quando ela pode resolver).
 */
export function LessonPlanGenerationStatus({
	status,
	errorMessage,
	isTakingTooLong,
	onReload,
	isReloading,
	onRetry,
	isRetrying,
	isRetryDisabled = false,
	canRetry = true,
}: LessonPlanGenerationStatusProps) {
	const hasFailed = status === "FAILED";
	const fallbackMessage = canRetry
		? FAILED_FALLBACK_MESSAGE
		: FAILED_WITHOUT_RETRY_FALLBACK_MESSAGE;
	const failureMessage = errorMessage || fallbackMessage;
	const waitingMessage = isTakingTooLong
		? TAKING_TOO_LONG_MESSAGE
		: GENERATING_MESSAGE;
	const message = hasFailed ? failureMessage : waitingMessage;

	// No Android quem anuncia a troca é a região viva do texto; o iOS precisa do anúncio explícito.
	useIosAnnouncement(message);

	if (hasFailed) {
		return (
			<View className={BLOCK_CLASS}>
				<Text
					accessibilityRole="alert"
					accessibilityLiveRegion="polite"
					className={MESSAGE_CLASS}
				>
					{message}
				</Text>
				{canRetry ? (
					<Button
						label="Tentar novamente"
						loading={isRetrying}
						disabled={isRetryDisabled}
						onPress={onRetry}
					/>
				) : null}
			</View>
		);
	}

	return (
		<View className={BLOCK_CLASS}>
			{isTakingTooLong ? null : (
				<ActivityIndicator
					accessible={false}
					importantForAccessibility="no"
					color={Colors.primary}
				/>
			)}
			<Text accessibilityLiveRegion="polite" className={MESSAGE_CLASS}>
				{message}
			</Text>
			<Text className={DETAIL_CLASS}>
				{isTakingTooLong ? TAKING_TOO_LONG_DETAIL : GENERATING_DETAIL}
			</Text>
			{isTakingTooLong ? (
				<Button label="Atualizar" loading={isReloading} onPress={onReload} />
			) : null}
		</View>
	);
}
