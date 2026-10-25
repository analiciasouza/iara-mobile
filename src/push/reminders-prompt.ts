import AsyncStorage from "@react-native-async-storage/async-storage";
import { notifications } from "./notifications-module";
import { readNotificationPermission } from "./register-device";

// A data de "Agora Não" fica no AsyncStorage: é preferência do aparelho, não dado sensível, e
// sobrevive ao logout, como a própria permissão do sistema. Token nunca passa por aqui.
const REMINDERS_SNOOZED_AT_KEY = "iara.reminders-snoozed-at";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Decisão da usuária em 22 de outubro de 2026 (`TODO.md` 2.11).
export const REMINDERS_SNOOZE_DAYS = 7;

const REMINDERS_SNOOZE_MS = REMINDERS_SNOOZE_DAYS * ONE_DAY_MS;

/** Guarda o momento em que a pessoa tocou "Agora Não". Falha ao gravar só faz a tela voltar antes. */
export async function snoozeRemindersPrompt(now = Date.now()): Promise<void> {
	try {
		await AsyncStorage.setItem(
			REMINDERS_SNOOZED_AT_KEY,
			new Date(now).toISOString(),
		);
	} catch {
		// Sem gravar, a tela aparece de novo na próxima abertura do Início, o que não prejudica ninguém.
	}
}

async function isSnoozed(now: number): Promise<boolean> {
	const snoozedAt = Date.parse(
		(await AsyncStorage.getItem(REMINDERS_SNOOZED_AT_KEY)) ?? "",
	);
	if (Number.isNaN(snoozedAt)) {
		return false;
	}
	return now - snoozedAt < REMINDERS_SNOOZE_MS;
}

/**
 * Se o Início deve abrir "Ativar lembretes": só enquanto a permissão nunca foi pedida e fora dos
 * 7 dias depois de um "Agora Não". Com permissão concedida ou negada, a tela não aparece.
 */
export async function shouldOfferRemindersPrompt(
	now = Date.now(),
): Promise<boolean> {
	// Sem push (Expo Go), não há permissão a pedir.
	if (!notifications) {
		return false;
	}
	try {
		const permission = await readNotificationPermission();
		if (permission !== notifications.PermissionStatus.UNDETERMINED) {
			return false;
		}
		return !(await isSnoozed(now));
	} catch {
		// Sem saber o status, não interromper o Início com uma tela que talvez não sirva.
		return false;
	}
}
