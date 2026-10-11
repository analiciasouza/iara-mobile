// TODO: mock. A API não informa a duração do vídeo nem o número de páginas e o tamanho do PDF
// (`TODO.md` 1.6): `WellbeingMedia` só tem `kind`, `file`, `caption` e `position`. Os valores
// abaixo são os do design, iguais para toda mídia, e nenhuma função daqui chama a rede. Quando
// o backend entregar os campos, as telas passam a ler da própria mídia e este arquivo sai.
import type { WellbeingMedia } from "@/api/wellbeing";

export type MockedPdfDetails = {
	pageCount: number;
	sizeLabel: string;
	// Página que a miniatura ilustrativa diz mostrar: o app não lê o arquivo.
	previewPage: number;
};

const MOCKED_VIDEO_DURATION_LABEL = "5 min";

const MOCKED_PDF_DETAILS: MockedPdfDetails = {
	pageCount: 8,
	sizeLabel: "2,4 MB",
	previewPage: 1,
};

/** Duração exibida em "Vídeo – 5 min". A mídia entra só para a troca pelo campo real ser direta. */
export function mockedVideoDurationLabel(_video: WellbeingMedia): string {
	return MOCKED_VIDEO_DURATION_LABEL;
}

/** Páginas, tamanho e página da miniatura do cartão "Material em PDF". */
export function mockedPdfDetails(_pdf: WellbeingMedia): MockedPdfDetails {
	return MOCKED_PDF_DETAILS;
}
