import type * as ExpoNotifications from "expo-notifications";

import { isRunningInExpoGo } from "@/lib/expo-go";

export type NotificationsModule = typeof ExpoNotifications;

/**
 * Carrega o `expo-notifications`, ou devolve `null` no Expo Go. O Expo Go do SDK 57 não traz o
 * módulo nativo dele, e só importar o pacote derruba o app na abertura. Lá o push fica desligado;
 * no development build e no APK ele funciona normalmente.
 */
export function loadNotifications(): NotificationsModule | null {
	if (isRunningInExpoGo()) {
		return null;
	}
	return require("expo-notifications");
}

export const notifications = loadNotifications();
