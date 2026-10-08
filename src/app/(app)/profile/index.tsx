// TODO: conteúdo provisório. A aba Perfil mostra a vitrine de componentes só para a
// conferência visual da Fase 2; ela sai quando a tela Meu Perfil for implementada (Fase 9).
// Ver `TODO.md` 5.18.
import { useRouter } from "expo-router";

import { ComponentShowcase } from "@/components/component-showcase";

export default function ProfileScreen() {
	const router = useRouter();

	// A seta aparece só para conferência: sem tela anterior, o toque não leva a lugar nenhum.
	const goBackIfPossible = () => {
		if (router.canGoBack()) {
			router.back();
		}
	};

	return <ComponentShowcase onBackPress={goBackIfPossible} />;
}
