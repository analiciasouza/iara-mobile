// TODO: conteúdo provisório. A aba Perfil mostra a vitrine de componentes só para a
// conferência visual da Fase 2; ela sai quando a tela Meu Perfil for implementada (Fase 9).
// Ver `TODO.md` 5.18.
import { useRouter } from "expo-router";
import { useState } from "react";

import { useAuth } from "@/auth/auth-context";
import { ComponentShowcase } from "@/components/component-showcase";

export default function ProfileScreen() {
	const router = useRouter();
	const { signOut } = useAuth();
	const [isSigningOut, setIsSigningOut] = useState(false);

	// A seta aparece só para conferência: sem tela anterior, o toque não leva a lugar nenhum.
	const goBackIfPossible = () => {
		if (router.canGoBack()) {
			router.back();
		}
	};

	// Ao sair, quem leva ao login é o auth gate do layout raiz. Se a limpeza da sessão no
	// aparelho falhar, a pessoa continua na tela e o botão volta a aceitar toque.
	const signOutOfApp = () => {
		setIsSigningOut(true);
		signOut().catch(() => setIsSigningOut(false));
	};

	return (
		<ComponentShowcase
			onBackPress={goBackIfPossible}
			onSignOutPress={signOutOfApp}
			isSigningOut={isSigningOut}
		/>
	);
}
