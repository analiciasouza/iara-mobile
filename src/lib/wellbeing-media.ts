import type {
	WellbeingMedia,
	WellbeingMediaKind,
	WellbeingModule,
} from "@/api/wellbeing";

function byPosition(media: readonly WellbeingMedia[]): WellbeingMedia[] {
	return [...media].sort((first, second) => first.position - second.position);
}

/**
 * Capa do módulo: a primeira imagem, pela ordem de `position`. A API não marca qual mídia é a
 * capa; a regra é decisão da usuária de 10 de outubro de 2026.
 */
export function coverImageOf(module: WellbeingModule): WellbeingMedia | null {
	return firstMediaOfKind(module, "IMAGE");
}

/** Mídias listadas no detalhe: vídeos, PDFs e as imagens que não são a capa, em ordem. */
export function attachmentsOf(module: WellbeingModule): WellbeingMedia[] {
	const cover = coverImageOf(module);
	return byPosition(module.media).filter((media) => media.id !== cover?.id);
}

/** Primeira mídia de um tipo, pela ordem de `position`; `null` quando o módulo não tem. */
export function firstMediaOfKind(
	module: WellbeingModule,
	kind: WellbeingMediaKind,
): WellbeingMedia | null {
	return byPosition(module.media).find((media) => media.kind === kind) ?? null;
}

/** Mídia de um tipo pelo id que veio na rota; `null` quando o módulo não a tem (ou é de outro tipo). */
export function findMediaOfKind(
	module: WellbeingModule,
	mediaId: string,
	kind: WellbeingMediaKind,
): WellbeingMedia | null {
	return (
		module.media.find((media) => media.id === mediaId && media.kind === kind) ??
		null
	);
}
