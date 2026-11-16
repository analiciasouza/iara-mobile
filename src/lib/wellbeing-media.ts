import type {
	WellbeingMedia,
	WellbeingMediaKind,
	WellbeingModule,
} from "@/api/wellbeing";

/** Imagem de capa pronta para a tela: a URL da API e a legenda lida pelo leitor de tela. */
export type WellbeingCoverImage = {
	url: string;
	// Vazia quando a capa não tem legenda: a imagem é decorativa.
	description: string;
};

function byPosition(media: readonly WellbeingMedia[]): WellbeingMedia[] {
	return [...media].sort((first, second) => first.position - second.position);
}

// Sem `cover`, a capa é a primeira mídia `IMAGE`, pela ordem de `position`, mesmo que o
// gerenciador web trate essa imagem só como anexo (decisão da usuária de 15 de novembro de 2026).
// O cache gravado antes da versão com `cover` não tem o campo: por isso a checagem é por valor
// vazio, e não só por `null`.
function fallbackCoverImageOf(module: WellbeingModule): WellbeingMedia | null {
	if (module.cover) {
		return null;
	}
	return firstMediaOfKind(module, "IMAGE");
}

/** Capa do módulo: `cover` quando existe; senão, a primeira imagem das mídias; `null` sem nenhuma. */
export function coverOf(module: WellbeingModule): WellbeingCoverImage | null {
	if (module.cover) {
		return { url: module.cover, description: "" };
	}
	const fallbackCover = fallbackCoverImageOf(module);
	return fallbackCover
		? { url: fallbackCover.file, description: fallbackCover.caption }
		: null;
}

/** URL da capa do módulo (regra de `coverOf`); `null` quando ele não tem capa. */
export function coverUrlOf(module: WellbeingModule): string | null {
	return coverOf(module)?.url ?? null;
}

/**
 * Mídias listadas no detalhe, em ordem. Com `cover`, todas, inclusive as imagens: no gerenciador
 * web a capa é separada e imagem é um tipo de anexo. Sem `cover`, a imagem que virou capa sai.
 */
export function attachmentsOf(module: WellbeingModule): WellbeingMedia[] {
	const fallbackCover = fallbackCoverImageOf(module);
	return byPosition(module.media).filter(
		(media) => media.id !== fallbackCover?.id,
	);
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
