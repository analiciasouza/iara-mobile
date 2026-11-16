import File from "lucide-react-native/icons/file";
import Link from "lucide-react-native/icons/link";
import Play from "lucide-react-native/icons/play";
import { Text, View } from "react-native";

import type { WellbeingMedia } from "@/api/wellbeing";
import { useVideoDuration } from "@/hooks/use-video-duration";
import { videoDurationLabel } from "@/lib/video-duration";
import type { WellbeingLink } from "@/lib/wellbeing-link";

import { MediaRow } from "./media-row";
import { WellbeingCover } from "./wellbeing-cover";

type WellbeingAttachmentListProps = {
	// Vídeos, PDFs e imagens (menos a que virou capa), já na ordem de exibição.
	attachments: readonly WellbeingMedia[];
	onVideoPress: (video: WellbeingMedia) => void;
	onPdfPress: (pdf: WellbeingMedia) => void;
	// Link externo do módulo, depois das mídias; `null` quando ele não tem.
	link: WellbeingLink | null;
	onLinkPress: (link: WellbeingLink) => void;
};

const PDF_ROW_LABEL = "Material de apoio – PDF";
const VIDEO_ROW_LABEL = "Vídeo";
export const LINK_ROW_HINT = "Abre no navegador";

// "Vídeo – 5 min" depois que a duração é lida do arquivo; até lá, ou se ela não vier, só "Vídeo".
function videoRowLabel(durationSeconds: number | null): string {
	return durationSeconds === null
		? VIDEO_ROW_LABEL
		: `${VIDEO_ROW_LABEL} – ${videoDurationLabel(durationSeconds)}`;
}

// A legenda é opcional no backend. Quando existe, entra no nome lido pelo leitor de tela, que é
// o que distingue dois vídeos (ou dois PDFs) do mesmo módulo.
function spokenLabel(rowLabel: string, { caption }: WellbeingMedia): string {
	return caption ? `${rowLabel}: ${caption}` : rowLabel;
}

type VideoRowProps = {
	video: WellbeingMedia;
	onPress: (video: WellbeingMedia) => void;
};

// Um componente por vídeo: cada linha tem o próprio player, que lê a duração e sai com a linha.
function VideoRow({ video, onPress }: VideoRowProps) {
	const label = videoRowLabel(useVideoDuration(video.file));

	return (
		<MediaRow
			icon={Play}
			label={label}
			accessibilityLabel={spokenLabel(label, video)}
			onPress={() => onPress(video)}
		/>
	);
}

// TODO: o design só mostra um vídeo e um PDF. Imagem além da capa não foi desenhada: aparece
// dentro do bloco, com a legenda embaixo, sem tela própria. A confirmar.
// TODO: o design não mostra link em Bem-Estar (o campo veio depois, no iara-web `c4e219f`). A
// linha do link, no fim do bloco, com o título, o domínio embaixo e o ícone de link, é escolha
// provisória, a confirmar com a usuária.
/**
 * Bloco de mídias do detalhe de bem-estar: uma linha por vídeo e por PDF, as demais imagens e,
 * por último, o link externo.
 */
export function WellbeingAttachmentList({
	attachments,
	onVideoPress,
	onPdfPress,
	link,
	onLinkPress,
}: WellbeingAttachmentListProps) {
	return (
		<View className="gap-two rounded-card bg-chip-tag p-three">
			{attachments.map((media) => {
				if (media.kind === "VIDEO") {
					return (
						<VideoRow key={media.id} video={media} onPress={onVideoPress} />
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
			{link ? (
				<MediaRow
					icon={Link}
					label={link.title}
					supportingText={link.domain}
					accessibilityHint={LINK_ROW_HINT}
					onPress={() => onLinkPress(link)}
				/>
			) : null}
		</View>
	);
}
