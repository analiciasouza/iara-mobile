import { Image } from "expo-image";
import ImageIcon from "lucide-react-native/icons/image";
import ImageOff from "lucide-react-native/icons/image-off";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { Colors, type ColorToken, Sizes } from "@/constants/theme";

export type WellbeingCoverTone = "neutral" | "contrast";

type WellbeingCoverProps = {
	// URL pronta da API (`cover` do módulo ou `file` da mídia); `null` quando não há imagem.
	imageUrl: string | null;
	// Legenda da imagem, lida pelo leitor de tela. Sem ela, a imagem é decorativa.
	description?: string;
	// Fundo do espaço reservado. `contrast` é para quando há texto claro por cima.
	tone?: WellbeingCoverTone;
	// Conteúdo desenhado por cima da imagem, como no conteúdo em destaque.
	children?: ReactNode;
};

export const UNAVAILABLE_IMAGE_LABEL = "Imagem indisponível";

const TONE_BACKGROUND_CLASS: Record<WellbeingCoverTone, string> = {
	neutral: "bg-surface-input",
	contrast: "bg-primary-dark",
};

const TONE_ICON_COLOR: Record<WellbeingCoverTone, ColorToken> = {
	neutral: "text-muted",
	contrast: "on-primary",
};

// TODO: o design não mostra módulo sem imagem nem imagem que falhou. O espaço reservado (fundo
// neutro com ícone) e a proporção 16:9, que não tem token de altura, são provisórios.
/**
 * Imagem de um módulo de bem-estar, com cache em disco (o que já foi visto abre sem rede).
 * Sem imagem, ou se ela não carregar, mostra um espaço reservado no lugar.
 */
export function WellbeingCover({
	imageUrl,
	description = "",
	tone = "neutral",
	children,
}: WellbeingCoverProps) {
	// Guarda a URL que falhou, e não um sim/não: quando a tela troca de imagem, a nova é tentada.
	const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
	const hasFailed = imageUrl !== null && failedImageUrl === imageUrl;
	const hasDescription = description !== "";

	return (
		<View
			className={`aspect-video w-full overflow-hidden rounded-card ${TONE_BACKGROUND_CLASS[tone]}`}
		>
			{imageUrl !== null && !hasFailed ? (
				<Image
					source={imageUrl}
					contentFit="cover"
					// O `expo-image` não recebe `className`: o preenchimento vai por `style`.
					style={StyleSheet.absoluteFill}
					accessible={hasDescription}
					accessibilityRole={hasDescription ? "image" : undefined}
					accessibilityLabel={hasDescription ? description : undefined}
					onError={() => setFailedImageUrl(imageUrl)}
				/>
			) : (
				<View
					className="flex-1 items-center justify-center"
					// A falta de imagem só é anunciada quando havia uma para carregar.
					accessible={hasFailed}
					accessibilityRole={hasFailed ? "image" : undefined}
					accessibilityLabel={hasFailed ? UNAVAILABLE_IMAGE_LABEL : undefined}
					importantForAccessibility={hasFailed ? "yes" : "no"}
				>
					{hasFailed ? (
						<ImageOff size={Sizes.icon} color={Colors[TONE_ICON_COLOR[tone]]} />
					) : (
						<ImageIcon
							size={Sizes.icon}
							color={Colors[TONE_ICON_COLOR[tone]]}
						/>
					)}
				</View>
			)}
			{children}
		</View>
	);
}
