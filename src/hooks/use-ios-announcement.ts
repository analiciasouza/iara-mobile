import { useEffect } from "react";
import { AccessibilityInfo, Platform } from "react-native";

/**
 * Anuncia ao leitor de tela do iOS uma mensagem que apareceu sem ação direta do usuário. No
 * Android quem faz isso é `accessibilityLiveRegion` no próprio texto; o iOS não tem região
 * viva e precisa do anúncio explícito.
 */
export function useIosAnnouncement(message: string | undefined): void {
	useEffect(() => {
		if (message && Platform.OS === "ios") {
			AccessibilityInfo.announceForAccessibility(message);
		}
	}, [message]);
}
