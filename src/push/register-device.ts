import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import {
	type PushDevicePlatform,
	registerPushDevice,
} from "@/api/push-devices";

export type DeviceRegistrationOutcome =
	| "registered"
	| "not-permitted"
	| "unsupported-device"
	| "failed";

// Mesmo id do canal que o Expo Push usa quando o push não informa `channelId`: o push do backend
// cai neste canal, e não num canal criado pelo sistema.
const ANDROID_CHANNEL_ID = "default";
// Nome do canal nas configurações de notificação do Android.
const ANDROID_CHANNEL_NAME = "Lembretes";

/** Status da permissão de notificação, sem pedir nada à pessoa. */
export async function readNotificationPermission(): Promise<Notifications.PermissionStatus> {
	const { status } = await Notifications.getPermissionsAsync();
	return status;
}

function pushDevicePlatform(): PushDevicePlatform | null {
	if (Platform.OS === "ios") {
		return "IOS";
	}
	if (Platform.OS === "android") {
		return "ANDROID";
	}
	return null;
}

// No Android 13 ou mais novo, o token e o diálogo de permissão dependem de existir um canal.
async function ensureAndroidChannel(): Promise<void> {
	if (Platform.OS !== "android") {
		return;
	}
	await Notifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
		name: ANDROID_CHANNEL_NAME,
		importance: Notifications.AndroidImportance.DEFAULT,
	});
}

function easProjectId(): string | null {
	const projectId: unknown = Constants.expoConfig?.extra?.eas?.projectId;
	return typeof projectId === "string" && projectId !== "" ? projectId : null;
}

/**
 * Registra o aparelho no backend, só se a permissão já tiver sido concedida: nunca abre o diálogo
 * do sistema. Chamado a cada entrada na sessão, porque o token muda em reinstalação e troca de
 * aparelho. Não lança: falha de registro não pode atrapalhar o login nem a tela.
 */
export async function registerDeviceIfPermitted(): Promise<DeviceRegistrationOutcome> {
	try {
		const platform = pushDevicePlatform();
		// Simulador e web não recebem push: não há token a registrar.
		if (!Device.isDevice || !platform) {
			return "unsupported-device";
		}
		// A permissão é conferida antes do canal: no Android 13, criar o canal sem permissão abriria
		// o diálogo do sistema fora da tela "Ativar lembretes".
		const permission = await readNotificationPermission();
		if (permission !== Notifications.PermissionStatus.GRANTED) {
			return "not-permitted";
		}
		const projectId = easProjectId();
		if (!projectId) {
			return "failed";
		}
		await ensureAndroidChannel();
		const { data: expoToken } = await Notifications.getExpoPushTokenAsync({
			projectId,
		});
		await registerPushDevice({ expo_token: expoToken, platform });
		// TODO: guardar o id do registro com `savePushDeviceId` (`src/auth/push-device-storage.ts`),
		// para o logout remover o aparelho. O backend devolve o `PushDevice` com `id`, mas o schema
		// declara `PushDeviceCreate`, sem `id`, na resposta 201 (`TODO.md` 1.8).
		return "registered";
	} catch {
		// Sem rede, sem serviço de push ou com erro do backend o registro fica para a próxima
		// entrada na sessão. Nada é registrado em log: o token identifica o aparelho.
		return "failed";
	}
}

/**
 * Pede a permissão, depois de a tela "Ativar lembretes" explicar o benefício, e registra o
 * aparelho se ela for concedida. Não lança: a tela volta ao Início em qualquer resultado.
 */
export async function requestPermissionAndRegister(): Promise<DeviceRegistrationOutcome> {
	try {
		await ensureAndroidChannel();
		const { status } = await Notifications.requestPermissionsAsync();
		if (status !== Notifications.PermissionStatus.GRANTED) {
			return "not-permitted";
		}
	} catch {
		return "failed";
	}
	return registerDeviceIfPermitted();
}
