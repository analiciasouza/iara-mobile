import Play from "lucide-react-native/icons/play";
import { Pressable, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { Colors, Sizes } from "@/constants/theme";

import { WellbeingCover } from "./wellbeing-cover";

type FeaturedWellbeingCardProps = {
	title: string;
	// `null` quando a categoria do módulo não está entre as exibidas.
	categoryName: string | null;
	// Duração do vídeo do módulo; `null` quando ele não tem vídeo (some também o botão de play).
	videoDurationLabel: string | null;
	imageUrl: string | null;
	onPress: () => void;
};

export const FEATURED_LABEL = "Conteúdo em destaque";

// TODO: o design põe o texto direto sobre a foto. A película `scrim` entre os dois é do app,
// para o texto claro continuar legível sobre qualquer imagem; o círculo do play usa `accent`
// (no design, um ciano mais claro, sem token). A confirmar.
/** Conteúdo em destaque no topo de Bem-Estar: a imagem com título, duração e categoria por cima. */
export function FeaturedWellbeingCard({
	title,
	categoryName,
	videoDurationLabel,
	imageUrl,
	onPress,
}: FeaturedWellbeingCardProps) {
	const spokenParts = [FEATURED_LABEL, title, videoDurationLabel, categoryName];

	return (
		<Pressable
			accessibilityRole="link"
			// O card inteiro é um controle só: o nome reúne o que está escrito nele.
			accessibilityLabel={spokenParts.filter(Boolean).join(", ")}
			onPress={onPress}
		>
			<WellbeingCover imageUrl={imageUrl} tone="contrast">
				<View className="absolute inset-0 flex-row items-end justify-between gap-three bg-scrim p-three">
					<View className="flex-1 gap-one">
						<Text className="font-sans-semibold text-on-primary text-title">
							{title}
						</Text>
						{videoDurationLabel ? (
							<Text className="font-sans text-caption text-on-primary">
								{videoDurationLabel}
							</Text>
						) : null}
						{categoryName ? <Chip variant="tag" label={categoryName} /> : null}
					</View>
					{videoDurationLabel ? (
						<View className="size-touch items-center justify-center self-center rounded-full bg-accent">
							<Play size={Sizes.icon} color={Colors["on-primary"]} />
						</View>
					) : null}
				</View>
			</WellbeingCover>
		</Pressable>
	);
}
