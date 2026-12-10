import { useLocalSearchParams } from "expo-router";
import { Text, View } from "react-native";

import { useWellbeingModule } from "@/api/wellbeing";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { VideoPlayer } from "@/components/video-player";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { findMediaOfKind } from "@/lib/wellbeing-media";

const SCREEN_TITLE = "Bem-Estar";
const VIDEO_NOT_FOUND_MESSAGE =
	"Não encontramos este vídeo. Ele pode ter sido removido.";
const VIDEO_OFFLINE_MESSAGE =
	"O vídeo precisa de conexão com a internet. Conecte-se para assistir.";

export default function WellbeingVideoScreen() {
	const { id, mediaId } = useLocalSearchParams<{
		id: string;
		mediaId: string;
	}>();
	const goBack = useGoBack("/wellbeing");
	const isOnline = useIsOnline();
	const moduleQuery = useWellbeingModule(id);
	const state = useQueryScreenState([moduleQuery]);

	const module = moduleQuery.data;
	const video = module ? findMediaOfKind(module, mediaId, "VIDEO") : null;

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando vídeo"
					skeleton={
						<>
							<Skeleton />
							<Skeleton shape="line" />
							<Skeleton shape="line" />
						</>
					}
				>
					{module && video ? (
						<>
							{/* O texto do módulo abre do cache, mas o vídeo é baixado na hora: sem rede, o
							    aviso ocupa o lugar do player em vez de ele falhar calado. */}
							{isOnline ? (
								<VideoPlayer sourceUrl={video.file} />
							) : (
								<FormAlert message={VIDEO_OFFLINE_MESSAGE} />
							)}
							<Text
								accessibilityRole="header"
								className="font-sans-semibold text-text text-title"
							>
								{module.title}
							</Text>
							{/* Subtítulo em negrito e instrução do design: o resumo do módulo e a legenda da
							    mídia, por decisão da usuária em 21 de outubro de 2026. Os dois são opcionais. */}
							{module.summary ? (
								<Text className="font-sans-semibold text-body text-text">
									{module.summary}
								</Text>
							) : null}
							{video.caption ? (
								<Text className="font-sans text-body text-text">
									{video.caption}
								</Text>
							) : null}
						</>
					) : (
						<EmptyState message={VIDEO_NOT_FOUND_MESSAGE} />
					)}
				</QueryStateView>
			</View>
		</Screen>
	);
}
