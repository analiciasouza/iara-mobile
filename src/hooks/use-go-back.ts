import { type Href, useRouter } from "expo-router";

/**
 * Ação da seta de voltar. Quem abre a tela direto por um link não tem tela anterior: nesse
 * caso a seta leva ao destino informado, em vez de não fazer nada.
 */
export function useGoBack(fallback: Href): () => void {
	const router = useRouter();

	return () => {
		if (router.canGoBack()) {
			router.back();
			return;
		}
		router.replace(fallback);
	};
}
