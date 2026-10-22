// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Dá tipo e nome às respostas do aparelho simuladas por `__mocks__/expo-notifications.js`: o
// status da permissão, a resposta ao pedido e o toque numa notificação.
import * as Notifications from "expo-notifications";

type PermissionStatusValue = `${Notifications.PermissionStatus}`;

type NotificationsMock = {
	mockEmitNotificationResponse: (
		response: Notifications.NotificationResponse,
	) => void;
	mockPermissionResponse: (
		status: PermissionStatusValue,
	) => Notifications.NotificationPermissionsStatus;
};

// No Jest, `expo-notifications` é o mock de `__mocks__/`, que exporta duas funções além da API do
// pacote. O tipo do pacote real não as conhece: daí a conversão.
const notificationsMock = Notifications as unknown as NotificationsMock;

/** Token que o mock devolve, o mesmo de `__mocks__/expo-notifications.js`. */
export const MOCK_EXPO_PUSH_TOKEN = "ExponentPushToken[jest-device]";

/** Status da permissão que o aparelho informa, antes de qualquer pedido. */
export function setNotificationPermission(status: PermissionStatusValue): void {
	jest
		.mocked(Notifications.getPermissionsAsync)
		.mockResolvedValue(notificationsMock.mockPermissionResponse(status));
}

/** O que a pessoa escolhe no diálogo do sistema; o status lido depois passa a ser o mesmo. */
export function answerPermissionRequest(status: PermissionStatusValue): void {
	jest
		.mocked(Notifications.requestPermissionsAsync)
		.mockImplementation(async () => {
			setNotificationPermission(status);
			return notificationsMock.mockPermissionResponse(status);
		});
}

/** Resposta montada como a do sistema, com o `data` que o backend mandou no push. */
export function notificationResponse(
	data: Record<string, unknown> | undefined,
): Notifications.NotificationResponse {
	// Só o `data` importa para o app; o restante é o mínimo para o objeto parecer o real.
	const response = {
		actionIdentifier: "expo.modules.notifications.actions.DEFAULT",
		notification: {
			date: 0,
			request: {
				identifier: "notification-1",
				trigger: null,
				content: {
					title: "Lembrete",
					subtitle: null,
					body: "Sua atividade começa em 30 minutos.",
					data,
					categoryIdentifier: null,
					sound: null,
				},
			},
		},
	};
	// O tipo real exige campos de plataforma que o app nunca lê.
	return response as unknown as Notifications.NotificationResponse;
}

/** Toque na notificação com o app aberto ou em segundo plano. */
export function tapNotification(
	data: Record<string, unknown> | undefined,
): void {
	notificationsMock.mockEmitNotificationResponse(notificationResponse(data));
}

/** App aberto do zero pelo toque na notificação: a resposta fica guardada pelo sistema. */
export function openAppFromNotification(
	data: Record<string, unknown> | undefined,
): void {
	jest
		.mocked(Notifications.getLastNotificationResponse)
		.mockReturnValue(notificationResponse(data));
}

/** Volta o mock ao padrão: permissão recusada, nenhuma notificação tocada, token de teste. */
export function resetNotificationsMock(): void {
	setNotificationPermission("denied");
	jest
		.mocked(Notifications.requestPermissionsAsync)
		.mockResolvedValue(notificationsMock.mockPermissionResponse("denied"));
	jest
		.mocked(Notifications.getExpoPushTokenAsync)
		.mockResolvedValue({ type: "expo", data: MOCK_EXPO_PUSH_TOKEN });
	jest.mocked(Notifications.getLastNotificationResponse).mockReturnValue(null);
	jest.mocked(Notifications.setNotificationChannelAsync).mockClear();
	jest.mocked(Notifications.setNotificationHandler).mockClear();
	jest.mocked(Notifications.clearLastNotificationResponse).mockClear();
	jest.mocked(Notifications.getExpoPushTokenAsync).mockClear();
	jest.mocked(Notifications.requestPermissionsAsync).mockClear();
	jest.mocked(Notifications.getPermissionsAsync).mockClear();
	jest
		.mocked(Notifications.addNotificationResponseReceivedListener)
		.mockClear();
}
