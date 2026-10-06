import { AlbertSans_400Regular } from "@expo-google-fonts/albert-sans/400Regular";
import { AlbertSans_500Medium } from "@expo-google-fonts/albert-sans/500Medium";
import { AlbertSans_600SemiBold } from "@expo-google-fonts/albert-sans/600SemiBold";
import { AlbertSans_700Bold } from "@expo-google-fonts/albert-sans/700Bold";

import { FontFamily } from "./theme";

// Cada arquivo é importado pelo próprio caminho: o índice do pacote puxaria os 18 pesos para o bundle.
export const AppFonts = {
	[FontFamily.sans]: AlbertSans_400Regular,
	[FontFamily["sans-medium"]]: AlbertSans_500Medium,
	[FontFamily["sans-semibold"]]: AlbertSans_600SemiBold,
	[FontFamily["sans-bold"]]: AlbertSans_700Bold,
};
