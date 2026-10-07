import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { Slot } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

import { AppFonts } from "@/constants/fonts";
import { queryClient, queryPersistOptions } from "@/lib/query-client";

import "../global.css";

// A splash fica visível até as fontes carregarem, para o texto não aparecer na fonte do sistema e trocar depois.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
	const [fontsLoaded, fontError] = useFonts(AppFonts);
	// Se a fonte falhar, o app abre com a fonte do sistema em vez de ficar preso na splash.
	const fontsSettled = fontsLoaded || fontError !== null;

	useEffect(() => {
		if (fontsSettled) {
			SplashScreen.hide();
		}
	}, [fontsSettled]);

	if (!fontsSettled) {
		return null;
	}

	return (
		<PersistQueryClientProvider
			client={queryClient}
			persistOptions={queryPersistOptions}
		>
			<Slot />
		</PersistQueryClientProvider>
	);
}
