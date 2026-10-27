import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";

import { AuthProvider, useAuth } from "@/auth/auth-context";
import { AnimatedSplash } from "@/components/animated-splash";
import { AppFonts } from "@/constants/fonts";
import { queryClient, queryPersistOptions } from "@/lib/query-client";
import {
	showNotificationsWhileAppIsOpen,
	usePushNotifications,
} from "@/push/notification-handlers";

import "../global.css";

// A splash fica visível até as fontes carregarem e a sessão ser lida do aparelho: o texto não
// aparece na fonte do sistema para trocar depois, e a tela de login não pisca para quem já entrou.
SplashScreen.preventAutoHideAsync();

// Vale para o app inteiro, desde a abertura: o push que chega com o app na frente também aparece.
showNotificationsWhileAppIsOpen();

// Único auth gate do app: nenhuma tela decide sozinha se está protegida. Sem sessão só existe o
// grupo `(auth)`; com sessão, só o `(app)`. Quando a sessão muda, o roteador troca de grupo.
function AuthGate() {
	const { status } = useAuth();
	const [fontsLoaded, fontError] = useFonts(AppFonts);
	// Se a fonte falhar, o app abre com a fonte do sistema em vez de ficar preso na splash.
	const fontsSettled = fontsLoaded || fontError !== null;
	const isReady = fontsSettled && status !== "restoring";
	const isSignedIn = status === "signed-in";
	// O splash animado roda uma vez por abertura do app: sair e entrar de novo não o repete.
	const [isSplashFinished, setIsSplashFinished] = useState(false);
	const finishSplash = useCallback(() => setIsSplashFinished(true), []);

	// O push depende da mesma decisão do gate: só com sessão e com as telas do `(app)` montadas.
	usePushNotifications(isReady && isSignedIn);

	useEffect(() => {
		if (isReady) {
			SplashScreen.hide();
		}
	}, [isReady]);

	if (!isReady) {
		return null;
	}

	// O app monta já por baixo do splash animado, que o cobre até a sequência terminar: quando a
	// camada some, a primeira tela está pronta, sem piscar nem esperar além da animação. Enquanto
	// coberto, o app sai da árvore de acessibilidade no Android; no iOS, quem o tira é o
	// `accessibilityViewIsModal` do splash.
	return (
		<View className="flex-1">
			<View
				className="flex-1"
				importantForAccessibility={
					isSplashFinished ? "auto" : "no-hide-descendants"
				}
			>
				<Stack screenOptions={{ headerShown: false }}>
					{/* Sem o destino explícito, o Expo Router manda para `/(auth)`, que não tem tela inicial. */}
					<Stack.Protected guard={isSignedIn} redirectTo="/login">
						<Stack.Screen name="(app)" />
					</Stack.Protected>
					<Stack.Protected guard={!isSignedIn}>
						<Stack.Screen name="(auth)" />
					</Stack.Protected>
				</Stack>
			</View>
			{isSplashFinished ? null : <AnimatedSplash onFinish={finishSplash} />}
		</View>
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
