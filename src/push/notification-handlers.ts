import type { NotificationResponse } from "expo-notifications";
import { type Href, useRouter } from "expo-router";
import { useEffect } from "react";

import { notifications } from "./notifications-module";
import { registerDeviceIfPermitted } from "./register-device";

const ACTIVITIES_LIST_ROUTE = "/lesson-plans/activities";

// O backend manda o id da atividade como UUID (combinado com a usuária em 22 de outubro de 2026,
// ainda a entregar no `send_reminder`). Qualquer outro valor abre a lista de atividades.
const UUID_PATTERN =
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Mostra a notificação mesmo com o app aberto. Sem isto, o push que chega com o app na frente
 * é descartado em silêncio.
 */
export function showNotificationsWhileAppIsOpen(): void {
	if (!notifications) {
		return;
	}
	notifications.setNotificationHandler({
		handleNotification: async () => ({
			shouldShowBanner: true,
			shouldShowList: true,
			shouldPlaySound: true,
			shouldSetBadge: false,
		}),
	});
}

/**
 * Tela que o toque na notificação abre. O `data` do push não faz parte do OpenAPI: o formato é
 * conferido aqui, em tempo de execução.
 */
export function routeForNotification(response: NotificationResponse): Href {
	const activityId = response.notification.request.content.data?.activity_id;
	if (typeof activityId !== "string" || !UUID_PATTERN.test(activityId)) {
		return ACTIVITIES_LIST_ROUTE;
	}
	return {
		pathname: "/lesson-plans/activities/[id]",
		params: { id: activityId },
	};
}

/**
 * Liga o push à sessão: registra o aparelho (se a permissão já foi concedida) e abre a tela da
 * notificação tocada, inclusive a que abriu o app fechado. Só age com sessão; quem decide se há
 * sessão é o auth gate de `src/app/_layout.tsx`.
 */
export function usePushNotifications(isSignedIn: boolean): void {
	const router = useRouter();

	useEffect(() => {
		// Cópia local: o TypeScript não mantém o `null` descartado de um import dentro de closures.
		const expoNotifications = notifications;
		if (!isSignedIn || !expoNotifications) {
			return;
		}
		// Também na sessão restaurada, não só no login: o token muda em reinstalação e troca de
		// aparelho, e a permissão pode ter sido concedida depois, nos ajustes do sistema.
		registerDeviceIfPermitted();

		const openNotification = (response: NotificationResponse) => {
			// Esquecida depois de usada: senão, o próximo login abriria de novo a mesma atividade.
			expoNotifications.clearLastNotificationResponse();
			router.push(routeForNotification(response));
		};

		// O toque que abriu o app fechado chega antes de este efeito existir: o sistema o guarda.
		const launchResponse = expoNotifications.getLastNotificationResponse();
		if (launchResponse) {
			openNotification(launchResponse);
		}

		const subscription =
			expoNotifications.addNotificationResponseReceivedListener(
				openNotification,
			);
		return () => subscription.remove();
	}, [isSignedIn, router]);
}
