import Constants from "expo-constants";
import * as Device from "expo-device";
import type { PermissionStatus } from "expo-notifications";
import { Platform } from "react-native";

import {
	type PushDevicePlatform,
	registerPushDevice,
} from "@/api/push-devices";
import { savePushDeviceId } from "@/auth/push-device-storage";

import {
	type NotificationsModule,
	notifications,
} from "./notifications-module";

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

/** Status da permissão de notificação, sem pedir nada à pessoa; `null` onde não há push (Expo Go). */
export async function readNotificationPermission(): Promise<PermissionStatus | null> {
	if (!notifications) {
		return null;
	}
	const { status } = await notifications.getPermissionsAsync();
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
async function ensureAndroidChannel(
	expoNotifications: NotificationsModule,
): Promise<void> {
	if (Platform.OS !== "android") {
		return;
	}
	await expoNotifications.setNotificationChannelAsync(ANDROID_CHANNEL_ID, {
		name: ANDROID_CHANNEL_NAME,
		importance: expoNotifications.AndroidImportance.DEFAULT,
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
		// Simulador, web e Expo Go não recebem push: não há token a registrar.
		if (!notifications || !Device.isDevice || !platform) {
			return "unsupported-device";
		}
		// A permissão é conferida antes do canal: no Android 13, criar o canal sem permissão abriria
		// o diálogo do sistema fora da tela "Ativar lembretes".
		const permission = await readNotificationPermission();
		if (permission !== notifications.PermissionStatus.GRANTED) {
			return "not-permitted";
		}
		const projectId = easProjectId();
		if (!projectId) {
			return "failed";
		}
		await ensureAndroidChannel(notifications);
		const { data: expoToken } = await notifications.getExpoPushTokenAsync({
			projectId,
		});
		const device = await registerPushDevice({
			expo_token: expoToken,
			platform,
		});
		// Sem o id guardado, o logout não tem como remover o aparelho no backend.
		await savePushDeviceId(device.id);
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
	if (!notifications) {
		return "unsupported-device";
	}
	try {
		await ensureAndroidChannel(notifications);
		const { status } = await notifications.requestPermissionsAsync();
		if (status !== notifications.PermissionStatus.GRANTED) {
			return "not-permitted";
		}
	} catch {
		return "failed";
	}
	return registerDeviceIfPermitted();
}
