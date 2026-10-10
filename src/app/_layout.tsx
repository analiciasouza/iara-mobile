import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { AuthProvider, useAuth } from "@/auth/auth-context";
import { AppFonts } from "@/constants/fonts";
import { queryClient, queryPersistOptions } from "@/lib/query-client";

import "../global.css";

// A splash fica visível até as fontes carregarem e a sessão ser lida do aparelho: o texto não
// aparece na fonte do sistema para trocar depois, e a tela de login não pisca para quem já entrou.
SplashScreen.preventAutoHideAsync();

// Único auth gate do app: nenhuma tela decide sozinha se está protegida. Sem sessão só existe o
// grupo `(auth)`; com sessão, só o `(app)`. Quando a sessão muda, o roteador troca de grupo.
function AuthGate() {
	const { status } = useAuth();
	const [fontsLoaded, fontError] = useFonts(AppFonts);
	// Se a fonte falhar, o app abre com a fonte do sistema em vez de ficar preso na splash.
	const fontsSettled = fontsLoaded || fontError !== null;
	const isReady = fontsSettled && status !== "restoring";
	const isSignedIn = status === "signed-in";

	useEffect(() => {
		if (isReady) {
			SplashScreen.hide();
		}
	}, [isReady]);

	if (!isReady) {
		return null;
	}

	return (
		<Stack screenOptions={{ headerShown: false }}>
			<Stack.Protected guard={isSignedIn}>
				<Stack.Screen name="(app)" />
			</Stack.Protected>
			<Stack.Protected guard={!isSignedIn}>
				<Stack.Screen name="(auth)" />
			</Stack.Protected>
		</Stack>
	);
}

export default function RootLayout() {
	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={queryPersistOptions}
		>
			<AuthProvider>
				<AuthGate />
			</AuthProvider>
		</PersistQueryClientProvider>
	);
}
