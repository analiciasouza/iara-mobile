import type { ReactNode } from "react";
import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const MODAL_CARD_BACKDROP_TEST_ID = "modal-card-backdrop";

type ModalCardProps = {
	visible: boolean;
	// Botão ou gesto de voltar do Android e gesto de escape do leitor de tela no iOS.
	onRequestClose: () => void;
	// Sem esta ação, tocar fora do cartão não faz nada: é o caso da confirmação, que só
	// fecha por uma escolha explícita.
	onBackdropPress?: () => void;
	children: ReactNode;
};

/** Cartão centralizado sobre a película `scrim`, base dos modais do app. */
export function ModalCard({
	visible,
	onRequestClose,
	onBackdropPress,
	children,
}: ModalCardProps) {
	const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();

	return (
		<Modal
			visible={visible}
			transparent
			statusBarTranslucent
			animationType="fade"
			onRequestClose={onRequestClose}
		>
			<View
				className="flex-1 bg-scrim"
				style={{ paddingTop: topInset, paddingBottom: bottomInset }}
			>
				<View className="flex-1 items-center justify-center p-five">
					{onBackdropPress ? (
						<Pressable
							testID={MODAL_CARD_BACKDROP_TEST_ID}
							// Atalho só para o toque: quem usa leitor de tela fecha pelos controles do
							// cartão ou pelo gesto de voltar, por isso a película fica fora da árvore.
							accessible={false}
							importantForAccessibility="no"
							onPress={onBackdropPress}
							className="absolute inset-0"
						/>
					) : null}
					<View
						accessibilityViewIsModal
						onAccessibilityEscape={onRequestClose}
						// `shrink` impede que um conteúdo longo empurre o cartão para fora da tela.
						className="w-full shrink rounded-card bg-surface-form p-four"
					>
						{children}
					</View>
				</View>
			</View>
		</Modal>
	);
}
