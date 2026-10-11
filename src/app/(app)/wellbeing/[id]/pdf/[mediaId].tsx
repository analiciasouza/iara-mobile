import { useLocalSearchParams } from "expo-router";
import { openBrowserAsync } from "expo-web-browser";
import { useState } from "react";
import { View } from "react-native";

import { useWellbeingModule, type WellbeingMedia } from "@/api/wellbeing";
import { CurvedHeader } from "@/components/curved-header";
import { PdfPreviewCard } from "@/components/pdf-preview-card";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Skeleton } from "@/components/ui/skeleton";
import { useGoBack } from "@/hooks/use-go-back";
import { useIsOnline } from "@/hooks/use-is-online";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { findMediaOfKind } from "@/lib/wellbeing-media";
import { mockedPdfDetails } from "@/mocks/wellbeing-media";

const SCREEN_TITLE = "Bem-Estar";
const PDF_NOT_FOUND_MESSAGE =
	"Não encontramos este material. Ele pode ter sido removido.";
const PDF_OFFLINE_MESSAGE =
	"Abrir o PDF exige conexão com a internet. Conecte-se e tente novamente.";
const PDF_OPEN_ERROR_MESSAGE =
	"Não foi possível abrir o PDF. Tente novamente em instantes.";

export default function WellbeingPdfScreen() {
	const { id, mediaId } = useLocalSearchParams<{
		id: string;
		mediaId: string;
	}>();
	const goBack = useGoBack("/wellbeing");
	const isOnline = useIsOnline();
	const moduleQuery = useWellbeingModule(id);
	const state = useQueryScreenState([moduleQuery]);
	const [alertMessage, setAlertMessage] = useState<string | null>(null);
	const [isOpening, setIsOpening] = useState(false);

	const module = moduleQuery.data;
	const pdf = module ? findMediaOfKind(module, mediaId, "PDF") : null;

	// O arquivo é aberto pelo navegador do sistema, com a URL que a API devolveu. Arquivo que o
	// servidor não entrega (404) aparece como erro lá dentro: o app não tem como saber antes.
	const openPdf = (file: WellbeingMedia["file"]) => {
		if (!isOnline) {
			setAlertMessage(PDF_OFFLINE_MESSAGE);
			return;
		}
		setAlertMessage(null);
		setIsOpening(true);
		openBrowserAsync(file)
			.catch(() => setAlertMessage(PDF_OPEN_ERROR_MESSAGE))
			.finally(() => setIsOpening(false));
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-four py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando material"
					skeleton={
						<>
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					{module && pdf ? (
						<>
							<PdfPreviewCard
								// A legenda é opcional no backend: sem ela, o material leva o título do módulo.
								name={pdf.caption || module.title}
								{...mockedPdfDetails(pdf)}
							/>
							{alertMessage ? <FormAlert message={alertMessage} /> : null}
							<Button
								label="Abrir PDF"
								loading={isOpening}
								onPress={() => openPdf(pdf.file)}
							/>
						</>
					) : (
						<EmptyState message={PDF_NOT_FOUND_MESSAGE} />
					)}
				</QueryStateView>
			</View>
		</Screen>
	);
}
