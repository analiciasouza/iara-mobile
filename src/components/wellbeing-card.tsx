import { Pressable, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { TextLinkAffordance } from "@/components/ui/text-link";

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
	const spokenParts = [title, categoryName, summary, READ_MORE_LABEL];

	return (
		<Pressable
			accessibilityRole="link"
			// O card inteiro é um controle só: o nome reúne o que está escrito nele.
			accessibilityLabel={spokenParts.filter(Boolean).join(", ")}
			onPress={onPress}
			className="gap-two rounded-card border border-border bg-background p-three"
		>
			<Text className="font-sans-medium text-label text-text">{title}</Text>
			{/* A capa anuncia a imagem que falhou; no Android, isso viraria um foco separado no card. */}
			<View
				accessibilityElementsHidden
				importantForAccessibility="no-hide-descendants"
			>
				<WellbeingCover imageUrl={imageUrl} />
			</View>
			{categoryName ? <Chip variant="tag" label={categoryName} /> : null}
			{summary ? (
				<Text className="font-sans text-input text-text">{summary}</Text>
			) : null}
			<TextLinkAffordance label={READ_MORE_LABEL} />
		</Pressable>
	);
}
