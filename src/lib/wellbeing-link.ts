import type { WellbeingModule } from "@/api/wellbeing";

/** Link externo do módulo, pronto para a tela. */
export type WellbeingLink = {
	url: string;
	title: string;
	// Domínio da URL, sem o "www.", mostrado como texto de apoio ("youtube.com").
	domain: string;
};

// Esquema, credenciais opcionais e o host, até a porta, o caminho, a busca ou o fragmento.
const URL_HOST_PATTERN = /^[a-z][a-z\d+.-]*:\/\/(?:[^@/?#]*@)?([^/?#:]+)/i;
const WWW_PREFIX = /^www\./i;

/** Domínio de uma URL, sem o "www."; a própria URL quando não dá para lê-lo. */
export function linkDomainOf(url: string): string {
	const host = URL_HOST_PATTERN.exec(url)?.[1];
	return host ? host.replace(WWW_PREFIX, "").toLowerCase() : url;
}

/**
 * Link do módulo; `null` quando `link_url` está vazio. O backend exige o título junto da URL;
 * se ele faltar mesmo assim, o domínio faz as vezes de título para a linha não ficar sem nome.
 */
export function wellbeingLinkOf(module: WellbeingModule): WellbeingLink | null {
	// O cache gravado antes da versão com link não tem o campo: vazio e ausente valem o mesmo.
	if (!module.link_url) {
		return null;
	}
	const domain = linkDomainOf(module.link_url);
	return {
		url: module.link_url,
		title: module.link_title || domain,
		domain,
	};
}
