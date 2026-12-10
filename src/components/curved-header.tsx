import { StatusBar } from "expo-status-bar";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import type { ReactNode } from "react";
import { Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { IconButton } from "@/components/ui/icon-button";
import { Colors, Sizes } from "@/constants/theme";

// `Sizes.header` é medido no centro, onde a curva desce mais: a parte reta termina antes.
const STRAIGHT_HEIGHT = Sizes.header - Sizes["header-curve"];

// Largura em unidades do próprio desenho, não em pixels: com `preserveAspectRatio="none"` o
// SVG é esticado até a largura da tela e mantém a profundidade da curva.
const CURVE_VIEWBOX_WIDTH = 100;

// O ponto de controle fica ao dobro da profundidade porque a curva quadrática passa pela
// metade do caminho até ele: assim o centro desce exatamente `header-curve`.
const CURVE_PATH = `M0 0 H${CURVE_VIEWBOX_WIDTH} Q${CURVE_VIEWBOX_WIDTH / 2} ${Sizes["header-curve"] * 2} 0 0 Z`;

export const CURVED_HEADER_CURVE_TEST_ID = "curved-header-curve";

type CurvedHeaderProps = {
	// Sem título e sem seta, a linha do título não é desenhada: é o cabeçalho do Início, que só
	// tem o conteúdo de `children`.
	title?: string;
	// Quem decide para onde voltar é a tela: sem esta ação, a seta não aparece.
	onBackPress?: () => void;
	children?: ReactNode;
};

export function CurvedHeader({
	title,
	onBackPress,
	children,
}: CurvedHeaderProps) {
	const { top: topInset } = useSafeAreaInsets();
	const hasTitleRow = title !== undefined || onBackPress !== undefined;

	return (
		<View>
			<StatusBar style="light" />
			<View
				className="bg-primary-dark px-five"
				style={{ paddingTop: topInset }}
			>
				{hasTitleRow ? (
					<View
						className="flex-row items-center gap-three"
						style={{ minHeight: STRAIGHT_HEIGHT }}
					>
						{onBackPress ? (
							<IconButton
								icon={ArrowLeft}
								accessibilityLabel="Voltar"
								color="on-primary"
								onPress={onBackPress}
							/>
						) : null}
						{/* Sem título, nenhum cabeçalho vazio é anunciado pelo leitor de tela. */}
						{title !== undefined ? (
							<Text
								accessibilityRole="header"
								className="flex-1 text-right font-sans-medium text-header-title text-on-primary"
							>
								{title}
							</Text>
						) : null}
					</View>
				) : null}
				{children}
			</View>
			<Svg
				testID={CURVED_HEADER_CURVE_TEST_ID}
				accessible={false}
				importantForAccessibility="no"
				width="100%"
				height={Sizes["header-curve"]}
				viewBox={`0 0 ${CURVE_VIEWBOX_WIDTH} ${Sizes["header-curve"]}`}
				preserveAspectRatio="none"
			>
				<Path d={CURVE_PATH} fill={Colors["primary-dark"]} />
			</Svg>
		</View>
	);
}
