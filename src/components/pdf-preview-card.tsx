import File from "lucide-react-native/icons/file";
import FileText from "lucide-react-native/icons/file-text";
import { Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

type PdfPreviewCardProps = {
	name: string;
	pageCount: number;
	sizeLabel: string;
	// Página que a miniatura diz mostrar, como em "1/8".
	previewPage: number;
};

const PAGE_WORD = { one: "página", many: "páginas" };

export function pdfSummaryLabel(pageCount: number, sizeLabel: string): string {
	const pageWord = pageCount === 1 ? PAGE_WORD.one : PAGE_WORD.many;
	return `PDF – ${pageCount} ${pageWord} • ${sizeLabel}`;
}

// TODO: a miniatura é ilustrativa: o app não lê o arquivo (decisão da usuária em 10 de outubro
// de 2026, sem biblioteca de PDF), então no lugar da primeira página fica um ícone. O fundo do
// cartão no design é um verde bem claro, sem token; usa `surface-teal` até a cor ser confirmada.
/** Cartão de "Material em PDF": nome, páginas e tamanho, e a miniatura com a paginação. */
export function PdfPreviewCard({
	name,
	pageCount,
	sizeLabel,
	previewPage,
}: PdfPreviewCardProps) {
	return (
		<View className="gap-three rounded-card bg-surface-teal p-three">
			<View className="flex-row items-center gap-two">
				<File size={Sizes.icon} color={Colors.accent} />
				<View className="flex-1">
					<Text className="font-sans-medium text-label text-text">{name}</Text>
					<Text className="font-sans text-caption text-text">
						{pdfSummaryLabel(pageCount, sizeLabel)}
					</Text>
				</View>
			</View>
			<View className="gap-two rounded-card bg-background p-three">
				<View
					accessible={false}
					importantForAccessibility="no"
					className="aspect-video w-full items-center justify-center rounded-card bg-surface-input"
				>
					<FileText size={Sizes.icon} color={Colors["text-muted"]} />
				</View>
				<Text
					accessibilityLabel={`Página ${previewPage} de ${pageCount}`}
					className="text-center font-sans text-caption text-text"
				>
					{`${previewPage}/${pageCount}`}
				</Text>
			</View>
		</View>
	);
}
