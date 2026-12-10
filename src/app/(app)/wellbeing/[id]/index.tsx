import { useLocalSearchParams, useRouter } from "expo-router";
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
import { Skeleton } from "@/components/ui/skeleton";
import { WellbeingAttachmentList } from "@/components/wellbeing-attachment-list";
import { WellbeingCover } from "@/components/wellbeing-cover";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { attachmentsOf, coverImageOf } from "@/lib/wellbeing-media";

const SCREEN_TITLE = "Bem-Estar";

export default function WellbeingModuleScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const goBack = useGoBack("/wellbeing");
	const moduleQuery = useWellbeingModule(id);
	// A etiqueta da categoria é um complemento: se as categorias não vierem, o conteúdo abre sem ela.
	const categoriesQuery = useWellbeingCategories();
	const state = useQueryScreenState([moduleQuery]);

	const module = moduleQuery.data;
	const category = categoriesQuery.data?.find(
		({ id: categoryId, is_active }) =>
			is_active && categoryId === module?.category,
	);
	const cover = module ? coverImageOf(module) : null;
	const attachments = module ? attachmentsOf(module) : [];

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
								imageUrl={cover?.file ?? null}
								description={cover?.caption}
							/>
							<Text
								accessibilityRole="header"
								className="font-sans-semibold text-text text-title"
							>
								{module.title}
							</Text>
							{category ? <Chip variant="tag" label={category.name} /> : null}
							<MarkdownText source={module.body} />
							{attachments.length > 0 ? (
								<WellbeingAttachmentList
									attachments={attachments}
									onVideoPress={openVideo}
									onPdfPress={openPdf}
								/>
							) : null}
						</>
					) : null}
				</QueryStateView>
			</View>
		</Screen>
	);
}
