// TODO: mock (`TODO.md` 5.26). A API não informa a duração do vídeo: por decisão da usuária em 21
// de outubro de 2026, o app a lê do player (`expo-video`) depois de carregar o vídeo (`TODO.md`
// 1.6). Só que a duração aparece no destaque da lista e no bloco de mídias do detalhe, antes de
// existir player; como mostrá-la ali ainda está em aberto. Até lá fica o valor do design, igual
// para todo vídeo, e nada daqui chama a rede.
import type { WellbeingMedia } from "@/api/wellbeing";

const MOCKED_VIDEO_DURATION_LABEL = "5 min";

/** Duração exibida em "Vídeo – 5 min". A mídia entra só para a troca pelo valor real ser direta. */
export function mockedVideoDurationLabel(_video: WellbeingMedia): string {
	return MOCKED_VIDEO_DURATION_LABEL;
}
