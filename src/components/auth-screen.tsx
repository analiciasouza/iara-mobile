import { StatusBar } from "expo-status-bar";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import type { ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { Screen } from "./screen";

type AuthScreenProps = {
	// Login e "Esqueceu a senha?" mostram o logotipo no topo; as outras duas telas, não.
	showLogo?: boolean;
	// Quem decide para onde voltar é a tela: sem esta ação, a linha "Voltar" não aparece.
	onBackPress?: () => void;
	children: ReactNode;
};

const BACK_LABEL = "Voltar";

/**
 * Moldura das telas de autenticação: fundo branco, sem cabeçalho curvo nem barra de abas, com a
 * barra de status escura (as telas internas usam a clara, declarada no `CurvedHeader`).
 */
export function AuthScreen({
	showLogo = false,
	onBackPress,
	children,
}: AuthScreenProps) {
	return (
		<Screen>
			<StatusBar style="dark" />
			<View className="gap-four py-four">
				{showLogo ? (
					// TODO: provisório. O arquivo de imagem do logotipo da IARA ainda não está em
					// `assets/` (`TODO.md` 5.12); até lá o nome ocupa o lugar dele, sem a estrela.
					<Text
						accessibilityRole="image"
						accessibilityLabel="IARA"
						className="py-four text-center font-sans-bold text-title text-text"
					>
						IARA
					</Text>
				) : null}
				{onBackPress ? (
					// A seta e o texto são um controle só: separados, o leitor de tela anunciaria dois
					// botões "Voltar" para a mesma ação.
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={BACK_LABEL}
						onPress={onBackPress}
						className="min-h-touch flex-row items-center justify-between"
					>
						<ArrowLeft size={Sizes.icon} color={Colors.text} />
						<Text className="font-sans text-label text-text">{BACK_LABEL}</Text>
					</Pressable>
				) : null}
				{children}
			</View>
		</Screen>
	);
}
