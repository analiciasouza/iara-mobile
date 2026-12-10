import { StatusBar } from "expo-status-bar";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import type { ReactNode } from "react";
import {
	Image,
	type ImageSourcePropType,
	Pressable,
	Text,
	View,
} from "react-native";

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
// `require` com caminho relativo, e não `import` pelo alias `@/assets`: o projeto não declara o
// tipo de módulo `.png` e o Jest só mapeia `@/` para `src/`.
const LOGO: ImageSourcePropType = require("../../assets/images/iara-logo.png");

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
					<Image
						source={LOGO}
						// Ao contrário de `Text`, `Image` não é elemento de acessibilidade por padrão:
						// sem isto o leitor de tela pula o logotipo.
						accessible
						accessibilityRole="image"
						accessibilityLabel="IARA"
						className="my-four h-logo-height w-logo-width self-center"
					/>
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
