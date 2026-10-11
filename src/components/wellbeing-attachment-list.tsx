import File from "lucide-react-native/icons/file";
import Play from "lucide-react-native/icons/play";
import { Text, View } from "react-native";

import type { WellbeingMedia } from "@/api/wellbeing";
import { mockedVideoDurationLabel } from "@/mocks/wellbeing-media";

import { MediaRow } from "./media-row";
import { WellbeingCover } from "./wellbeing-cover";

type WellbeingAttachmentListProps = {
	// Vídeos, PDFs e imagens que não são a capa, já na ordem de exibição.
	attachments: readonly WellbeingMedia[];
	onVideoPress: (video: WellbeingMedia) => void;
	onPdfPress: (pdf: WellbeingMedia) => void;
};

const PDF_ROW_LABEL = "Material de apoio – PDF";

function videoRowLabel(video: WellbeingMedia): string {
	return `Vídeo – ${mockedVideoDurationLabel(video)}`;
}

// A legenda é opcional no backend. Quando existe, entra no nome lido pelo leitor de tela, que é
// o que distingue dois vídeos (ou dois PDFs) do mesmo módulo.
function spokenLabel(rowLabel: string, { caption }: WellbeingMedia): string {
	return caption ? `${rowLabel}: ${caption}` : rowLabel;
}

// TODO: o design só mostra um vídeo e um PDF. Imagem além da capa não foi desenhada: aparece
// dentro do bloco, com a legenda embaixo, sem tela própria. A confirmar.
/** Bloco de mídias do detalhe de bem-estar: uma linha por vídeo e por PDF, e as demais imagens. */
export function WellbeingAttachmentList({
	attachments,
	onVideoPress,
	onPdfPress,
}: WellbeingAttachmentListProps) {
	return (
		<View className="gap-two rounded-card bg-chip-tag p-three">
			{attachments.map((media) => {
				if (media.kind === "VIDEO") {
					return (
						<MediaRow
							key={media.id}
							icon={Play}
							label={videoRowLabel(media)}
							accessibilityLabel={spokenLabel(videoRowLabel(media), media)}
							onPress={() => onVideoPress(media)}
						/>
					);
				}

				if (media.kind === "PDF") {
					return (
						<MediaRow
							key={media.id}
							icon={File}
							label={PDF_ROW_LABEL}
							accessibilityLabel={spokenLabel(PDF_ROW_LABEL, media)}
							onPress={() => onPdfPress(media)}
						/>
					);
				}

				return (
					<View key={media.id} className="gap-one">
						<WellbeingCover imageUrl={media.file} description={media.caption} />
						{media.caption ? (
							<Text className="font-sans text-caption text-text">
								{media.caption}
							</Text>
						) : null}
					</View>
				);
			})}
		</View>
	);
}
