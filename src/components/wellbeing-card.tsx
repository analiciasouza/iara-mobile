import { Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { TextLink } from "@/components/ui/text-link";

import { WellbeingCover } from "./wellbeing-cover";

type WellbeingCardProps = {
	title: string;
	// `null` quando a categoria do módulo não está entre as exibidas.
	categoryName: string | null;
	// O resumo é opcional no backend: vazio, a linha não é desenhada.
	summary: string;
	imageUrl: string | null;
	onPress: () => void;
};

export const READ_MORE_LABEL = "Leia Mais";

// TODO: o card do design tem sombra, e não há token de sombra: a borda `border` marca o limite
// do card até lá. A etiqueta do design é azul, cor sem token; usa o `Chip` `tag`.
/** Card de "Tópicos de saúde mental": título, imagem, etiqueta da categoria, resumo e "Leia Mais". */
export function WellbeingCard({
	title,
	categoryName,
	summary,
	imageUrl,
	onPress,
}: WellbeingCardProps) {
	return (
		<View className="gap-two rounded-card border border-border bg-background p-three">
			<Text className="font-sans-medium text-label text-text">{title}</Text>
			<WellbeingCover imageUrl={imageUrl} />
			{categoryName ? <Chip variant="tag" label={categoryName} /> : null}
			{summary ? (
				<Text className="font-sans text-input text-text">{summary}</Text>
			) : null}
			<TextLink
				label={READ_MORE_LABEL}
				// Vários cards têm o mesmo "Leia Mais": o nome lido diz de qual conteúdo é.
				accessibilityLabel={`${READ_MORE_LABEL}: ${title}`}
				onPress={onPress}
			/>
		</View>
	);
}
