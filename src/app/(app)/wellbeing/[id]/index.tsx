import { useLocalSearchParams, useRouter } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { Text, View } from "react-native";

import {
	useWellbeingCategories,
	useWellbeingModule,
	type WellbeingMedia,
} from "@/api/wellbeing";
import { CurvedHeader } from "@/components/curved-header";
import { MarkdownText } from "@/components/markdown-text";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Chip } from "@/components/ui/chip";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { WellbeingAttachmentList } from "@/components/wellbeing-attachment-list";
import { WellbeingCover } from "@/components/wellbeing-cover";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { type WellbeingLink, wellbeingLinkOf } from "@/lib/wellbeing-link";
import { attachmentsOf, coverOf } from "@/lib/wellbeing-media";

const SCREEN_TITLE = "Bem-Estar";
const LINK_OFFLINE_MESSAGE =
	"Abrir o link exige conexão com a internet. Conecte-se e tente novamente.";
const LINK_OPEN_ERROR_MESSAGE =
	"Não foi possível abrir o link. Tente novamente em instantes.";

export default function WellbeingModuleScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const goBack = useGoBack("/wellbeing");
	const isOnline = useIsOnline();
	const moduleQuery = useWellbeingModule(id);
	// A etiqueta da categoria é um complemento: se as categorias não vierem, o conteúdo abre sem ela.
	const categoriesQuery = useWellbeingCategories();
	const state = useQueryScreenState([moduleQuery]);
	const [linkAlertMessage, setLinkAlertMessage] = useState<string | null>(null);

	const module = moduleQuery.data;
	const category = categoriesQuery.data?.find(
		({ id: categoryId, is_active }) =>
			is_active && categoryId === module?.category,
	);
	const cover = module ? coverOf(module) : null;
	const attachments = module ? attachmentsOf(module) : [];
	const link = module ? wellbeingLinkOf(module) : null;

	const openVideo = (video: WellbeingMedia) => {
		router.push({
			pathname: "/wellbeing/[id]/video/[mediaId]",
			params: { id, mediaId: video.id },
		});
	};

	const openPdf = (pdf: WellbeingMedia) => {
		router.push({
			pathname: "/wellbeing/[id]/pdf/[mediaId]",
			params: { id, mediaId: pdf.id },
		});
	};

	// O link abre no navegador do sistema, como o PDF. Página que não carrega aparece como erro
	// lá dentro: o app só fica sabendo quando o navegador nem chega a abrir.
	const openLink = ({ url }: WellbeingLink) => {
		if (!isOnline) {
			setLinkAlertMessage(LINK_OFFLINE_MESSAGE);
			return;
		}
		setLinkAlertMessage(null);
		openBrowserAsync(url).catch(() =>
			setLinkAlertMessage(LINK_OPEN_ERROR_MESSAGE),
		);
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando conteúdo"
					skeleton={
						<>
							<Skeleton />
							<Skeleton shape="line" />
							<Skeleton shape="line" />
							<Skeleton />
						</>
					}
				>
					{module ? (
						<>
							<WellbeingCover
								imageUrl={cover?.url ?? null}
								description={cover?.description}
							/>
							<Text
								accessibilityRole="header"
								className="font-sans-semibold text-text text-title"
							>
								{module.title}
							</Text>
							{category ? <Chip variant="tag" label={category.name} /> : null}
							<MarkdownText source={module.body} />
							{attachments.length > 0 || link ? (
								<WellbeingAttachmentList
									attachments={attachments}
									onVideoPress={openVideo}
									onPdfPress={openPdf}
									link={link}
									onLinkPress={openLink}
								/>
							) : null}
							{linkAlertMessage ? (
								<FormAlert message={linkAlertMessage} />
							) : null}
						</>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
