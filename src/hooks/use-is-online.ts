import { onlineManager } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";

const subscribeToNetwork = (onNetworkChange: () => void) =>
	onlineManager.subscribe(onNetworkChange);
const readNetworkState = () => onlineManager.isOnline();

/**
 * Diz se o aparelho tem rede, pela mesma fonte que pausa as buscas do TanStack Query: o
 * `onlineManager`, ligado ao NetInfo em `src/lib/query-client.ts`. Estado de rede ainda
 * desconhecido conta como online.
 */
export function useIsOnline(): boolean {
	return useSyncExternalStore(subscribeToNetwork, readNetworkState);
}
