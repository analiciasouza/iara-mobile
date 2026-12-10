import { ActivityIndicator, FlatList, Text, View } from "react-native";

import type { AppNotification } from "@/api/notifications";
import { QueryStateView } from "@/components/query-state-view";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { ModalCard } from "@/components/ui/modal-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Colors } from "@/constants/theme";
import type { QueryScreenState } from "@/hooks/use-query-screen-state";
import { relativeShortDateTime } from "@/lib/dates";

type NotificationSummary = Pick<
	AppNotification,
	"id" | "title" | "message" | "created_at"
>;

type NotificationsModalProps = {
	visible: boolean;
	// Estado da busca da primeira página: carregando, erro com nova tentativa ou pronto.
	state: QueryScreenState;
	// As notificações das páginas já carregadas, da mais recente à mais antiga, como a API devolve.
	notifications: readonly NotificationSummary[];
	isLoadingMore: boolean;
	// Mensagem da falha ao buscar a página seguinte; `null` sem falha.
	loadMoreError: string | null;
	// Chamado perto do fim da lista: é quando a página seguinte é pedida.
	onEndReached: () => void;
	onLoadMorePress: () => void;
	onRequestClose: () => void;
};

export const NO_NOTIFICATIONS_MESSAGE = "Nenhuma notificação no momento.";
export const LOADING_NOTIFICATIONS_LABEL = "Carregando notificações";
export const LOADING_MORE_NOTIFICATIONS_LABEL = "Carregando mais notificações";
export const NOTIFICATIONS_LIST_TEST_ID = "notifications-list";
export const LOAD_MORE_NOTIFICATIONS_LABEL = "Carregar mais notificações";

// Fração da altura da lista, antes do fim, em que a página seguinte já é pedida.
const NEXT_PAGE_THRESHOLD = 0.5;

function NotificationItem({
	notification,
}: {
	notification: NotificationSummary;
}) {
	return (
		<View accessible className="gap-half border-border border-b pb-two">
			<Text className="font-sans-semibold text-label text-text">
				{notification.title}
			</Text>
			<Text className="font-sans text-caption text-text">
				{notification.message}
			</Text>
			<Text className="font-sans text-caption text-text-muted">
				{relativeShortDateTime(notification.created_at)}
			</Text>
		</View>
	);
}

// TODO: o design mostra o sino, mas não o que ele abre. A lista em cartão centralizado, sobre o
// `ModalCard`, com a data de cada notificação, é provisória até a tela ou o painel de
// notificações ser desenhado. O design também não tem ícone por tipo (`kind`).
/** Lista das notificações aberta pelo sino do Início. Fecha pelo botão, tocando fora ou voltando. */
export function NotificationsModal({
	visible,
	state,
	notifications,
	isLoadingMore,
	loadMoreError,
	onEndReached,
	onLoadMorePress,
	onRequestClose,
}: NotificationsModalProps) {
	return (
		<ModalCard
			visible={visible}
			onRequestClose={onRequestClose}
			onBackdropPress={onRequestClose}
		>
			<View className="shrink gap-three">
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-text text-title"
				>
					Notificações
				</Text>
				<QueryStateView
					state={state}
					loadingLabel={LOADING_NOTIFICATIONS_LABEL}
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton shape="line" />
							<Skeleton shape="line" />
						</>
					}
				>
					{notifications.length === 0 ? (
						<Text className="font-sans text-body text-text">
							{NO_NOTIFICATIONS_MESSAGE}
						</Text>
					) : (
						<FlatList
							testID={NOTIFICATIONS_LIST_TEST_ID}
							accessibilityRole="list"
							data={notifications}
							keyExtractor={(notification) => notification.id}
							className="shrink"
							contentContainerClassName="gap-two"
							onEndReached={onEndReached}
							onEndReachedThreshold={NEXT_PAGE_THRESHOLD}
							renderItem={({ item }) => (
								<NotificationItem notification={item} />
							)}
							ListFooterComponent={
								<>
									{isLoadingMore ? (
										<ActivityIndicator
											accessible
											accessibilityRole="progressbar"
											accessibilityLabel={LOADING_MORE_NOTIFICATIONS_LABEL}
											color={Colors.primary}
										/>
									) : null}
									{loadMoreError ? (
										<View className="gap-two">
											<FormAlert message={loadMoreError} />
											<Button
												variant="text"
												label={LOAD_MORE_NOTIFICATIONS_LABEL}
												onPress={onLoadMorePress}
											/>
										</View>
									) : null}
								</>
							}
						/>
					)}
				</QueryStateView>
				<Button label="Fechar" onPress={onRequestClose} />
			</View>
		</ModalCard>
	);
}
