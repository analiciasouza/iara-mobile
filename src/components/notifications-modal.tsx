import { Text, View } from "react-native";

import { Button } from "@/components/ui/button";
import { ModalCard } from "@/components/ui/modal-card";

type NotificationSummary = {
	id: string;
	title: string;
	message: string;
};

type NotificationsModalProps = {
	visible: boolean;
	notifications: readonly NotificationSummary[];
	onRequestClose: () => void;
};

export const NO_NOTIFICATIONS_MESSAGE = "Nenhuma notificação no momento.";

// TODO: o design mostra o sino, mas não o que ele abre. A lista em cartão centralizado, sobre o
// `ModalCard`, é provisória até a tela ou o painel de notificações ser desenhado.
/** Lista das notificações aberta pelo sino do Início. Fecha pelo botão, tocando fora ou voltando. */
export function NotificationsModal({
	visible,
	notifications,
	onRequestClose,
}: NotificationsModalProps) {
	return (
		<ModalCard
			visible={visible}
			onRequestClose={onRequestClose}
			onBackdropPress={onRequestClose}
		>
			<View className="gap-three">
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-text text-title"
				>
					Notificações
				</Text>
				{notifications.length === 0 ? (
					<Text className="font-sans text-body text-text">
						{NO_NOTIFICATIONS_MESSAGE}
					</Text>
				) : (
					<View accessibilityRole="list" className="gap-two">
						{notifications.map((notification) => (
							<View
								key={notification.id}
								accessible
								className="gap-half border-border border-b pb-two"
							>
								<Text className="font-sans-semibold text-label text-text">
									{notification.title}
								</Text>
								<Text className="font-sans text-caption text-text">
									{notification.message}
								</Text>
							</View>
						))}
					</View>
				)}
				<Button label="Fechar" onPress={onRequestClose} />
			</View>
		</ModalCard>
	);
}
