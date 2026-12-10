import File from "lucide-react-native/icons/file";
import FileText from "lucide-react-native/icons/file-text";
import { Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";
import { fileSizeLabel } from "@/lib/file-size";

type PdfPreviewCardProps = {
	name: string;
	// `null` quando o backend não sabe: mídia enviada antes do campo existir, ou PDF ilegível.
	pageCount: number | null;
	// `null` na mídia enviada antes do campo existir.
	sizeBytes: number | null;
};

const PAGE_WORD = { one: "página", many: "páginas" };
const FILE_KIND_LABEL = "PDF";
// A miniatura é ilustrativa e diz mostrar sempre a primeira página.
const PREVIEW_PAGE = 1;

function pageCountLabel(pageCount: number): string {
	const pageWord = pageCount === 1 ? PAGE_WORD.one : PAGE_WORD.many;
	return `${pageCount} ${pageWord}`;
}

/** "PDF – 8 páginas • 2,4 MB"; cada parte desconhecida sai sozinha, e sem as duas fica "PDF". */
export function pdfSummaryLabel(
	pageCount: number | null,
	sizeBytes: number | null,
): string {
	const details = [
		pageCount === null ? null : pageCountLabel(pageCount),
		sizeBytes === null ? null : fileSizeLabel(sizeBytes),
	].filter((detail) => detail !== null);
	return details.length > 0
		? `${FILE_KIND_LABEL} – ${details.join(" • ")}`
		: FILE_KIND_LABEL;
}

// TODO: a miniatura é ilustrativa: o app não lê o arquivo (decisão da usuária em 10 de outubro
// de 2026, sem biblioteca de PDF), então no lugar da primeira página fica um ícone. O fundo do
// cartão no design é um verde bem claro, sem token; usa `surface-teal` até a cor ser confirmada.
/** Cartão de "Material em PDF": nome, páginas e tamanho, e a miniatura com a paginação. */
export function PdfPreviewCard({
	name,
	pageCount,
	sizeBytes,
}: PdfPreviewCardProps) {
	return (
		<View className="gap-three rounded-card bg-surface-teal p-three">
			<View className="flex-row items-center gap-two">
				<File size={Sizes.icon} color={Colors.accent} />
				<View className="flex-1">
					<Text className="font-sans-medium text-label text-text">{name}</Text>
					<Text className="font-sans text-caption text-text">
						{pdfSummaryLabel(pageCount, sizeBytes)}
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
				{/* Sem o número de páginas, a paginação da miniatura não tem o que dizer. */}
				{pageCount === null ? null : (
					<Text
						accessibilityLabel={`Página ${PREVIEW_PAGE} de ${pageCount}`}
						className="text-center font-sans text-caption text-text"
					>
						{`${PREVIEW_PAGE}/${pageCount}`}
					</Text>
				)}
			</View>
		</View>
	);
}
