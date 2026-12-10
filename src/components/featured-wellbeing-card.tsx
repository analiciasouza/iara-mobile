import Play from "lucide-react-native/icons/play";
import { Pressable, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { Colors, Sizes } from "@/constants/theme";
import { useVideoDuration } from "@/hooks/use-video-duration";
import { videoDurationLabel } from "@/lib/video-duration";

import { WellbeingCover } from "./wellbeing-cover";

type FeaturedWellbeingCardProps = {
	title: string;
	// `null` quando a categoria do módulo não está entre as exibidas.
	categoryName: string | null;
	// Vídeo do módulo; `null` quando ele não tem vídeo (some também o botão de play).
	videoUrl: string | null;
	imageUrl: string | null;
	onPress: () => void;
};

export const FEATURED_LABEL = "Conteúdo em destaque";
// O círculo do play é só desenho (o card inteiro é o link): o teste o acha por este id.
const PLAY_ICON_TEST_ID = "featured-play";

// TODO: o design põe o texto direto sobre a foto. A película `scrim` entre os dois é do app,
// para o texto claro continuar legível sobre qualquer imagem; o círculo do play usa `accent`
// (no design, um ciano mais claro, sem token). A confirmar.
/** Conteúdo em destaque no topo de Bem-Estar: a imagem com título, duração e categoria por cima. */
export function FeaturedWellbeingCard({
	title,
	categoryName,
	videoUrl,
	imageUrl,
	onPress,
}: FeaturedWellbeingCardProps) {
	// A duração é lida do arquivo e só aparece depois de conhecida. O design traz depois dela o
	// tipo do conteúdo ("– meditação"); por decisão da usuária, a linha mostra só a duração, e a
	// categoria fica no chip.
	const durationSeconds = useVideoDuration(videoUrl);
	const durationLabel =
		durationSeconds === null ? null : videoDurationLabel(durationSeconds);
	const spokenParts = [FEATURED_LABEL, title, durationLabel, categoryName];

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
						{durationLabel ? (
							<Text className="font-sans text-caption text-on-primary">
								{durationLabel}
							</Text>
						) : null}
						{categoryName ? <Chip variant="tag" label={categoryName} /> : null}
					</View>
					{videoUrl ? (
						<View
							testID={PLAY_ICON_TEST_ID}
							className="size-touch items-center justify-center self-center rounded-full bg-accent"
						>
							<Play size={Sizes.icon} color={Colors["on-primary"]} />
						</View>
					) : null}
				</View>
			</WellbeingCover>
		</Pressable>
	);
}
