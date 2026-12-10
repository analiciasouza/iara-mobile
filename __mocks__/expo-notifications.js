// O `expo-notifications` é módulo nativo e não existe no Jest. Este mock responde como um aparelho
// em que a pessoa já recusou as notificações: assim, nenhum teste que abre o Início é levado à tela
// "Ativar lembretes" nem registra o aparelho sem pedir. O teste escolhe outra resposta pelas funções
// de `src/test-support/notifications-mock.ts`, que também simulam o toque numa notificação.
const PermissionStatus = {
	GRANTED: "granted",
	UNDETERMINED: "undetermined",
	DENIED: "denied",
};

const AndroidImportance = {
	UNKNOWN: 0,
	UNSPECIFIED: 1,
	NONE: 2,
	MIN: 3,
	LOW: 4,
	DEFAULT: 5,
	HIGH: 6,
	MAX: 7,
};

const responseListeners = new Set();

function permissionResponse(status) {
	return {
		status,
		granted: status === PermissionStatus.GRANTED,
		canAskAgain: status === PermissionStatus.UNDETERMINED,
		expires: "never",
	};
}

module.exports = {
	PermissionStatus,
	AndroidImportance,
	getPermissionsAsync: jest.fn(async () =>
		permissionResponse(PermissionStatus.DENIED),
	),
	requestPermissionsAsync: jest.fn(async () =>
		permissionResponse(PermissionStatus.DENIED),
	),
	getExpoPushTokenAsync: jest.fn(async () => ({
		type: "expo",
		data: "ExponentPushToken[jest-device]",
	})),
	setNotificationChannelAsync: jest.fn(async () => null),
	setNotificationHandler: jest.fn(),
	getLastNotificationResponse: jest.fn(() => null),
	clearLastNotificationResponse: jest.fn(),
	addNotificationResponseReceivedListener: jest.fn((listener) => {
		responseListeners.add(listener);
		return { remove: () => responseListeners.delete(listener) };
	}),
	// Só do mock: entrega a resposta a quem ouve o toque, como o sistema faz com o app aberto.
	mockEmitNotificationResponse: (response) => {
		for (const listener of responseListeners) {
			listener(response);
		}
	},
	mockPermissionResponse: permissionResponse,
};
