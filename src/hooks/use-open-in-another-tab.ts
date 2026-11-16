import { type Href, useRouter } from "expo-router";
import { useCallback } from "react";

/**
 * Abre uma tela de segundo nível de outra aba. O `withAnchor` põe a tela inicial daquela aba
 * por baixo, na pilha dela: o voltar cai nela, e não na aba de onde a pessoa veio. Sem ele, o
 * `anchor` do layout da aba só vale para quem chega por link, não para um `push`.
 */
export function useOpenInAnotherTab(): (href: Href) => void {
	const router = useRouter();

	return useCallback(
		(href: Href) => router.push(href, { withAnchor: true }),
		[router],
	);
}
