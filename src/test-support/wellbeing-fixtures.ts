// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Dados de bem-estar no formato do schema e um atalho para o backend de mentira respondê-los.
import type {
	WellbeingCategory,
	WellbeingMedia,
	WellbeingModule,
} from "@/api/wellbeing";

import type { FakeApi } from "./fake-api";

const TIMESTAMP = "2026-10-01T12:00:00Z";
const MEDIA_HOST = "http://192.168.0.10:8000/media/wellbeing";

export const MENTAL_HEALTH: WellbeingCategory = {
	id: "c1a1f6de-0000-4000-8000-000000000001",
	name: "Saúde mental",
	position: 1,
	is_active: true,
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export const BALANCE: WellbeingCategory = {
	...MENTAL_HEALTH,
	id: "c1a1f6de-0000-4000-8000-000000000002",
	name: "Equilíbrio",
	position: 2,
};

export const INACTIVE_CATEGORY: WellbeingCategory = {
	...MENTAL_HEALTH,
	id: "c1a1f6de-0000-4000-8000-000000000003",
	name: "Arquivada",
	position: 3,
	is_active: false,
};

export const COVER_IMAGE: WellbeingMedia = {
	id: "aa000000-0000-4000-8000-000000000001",
	kind: "IMAGE",
	file: `${MEDIA_HOST}/respire.jpg`,
	caption: "Mãos em posição de meditação",
	position: 1,
	size_bytes: null,
	page_count: null,
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export const VIDEO: WellbeingMedia = {
	...COVER_IMAGE,
	id: "aa000000-0000-4000-8000-000000000002",
	kind: "VIDEO",
	file: `${MEDIA_HOST}/respire.mp4`,
	caption: "Reserve alguns minutos para seguir esta prática.",
	position: 2,
};

export const PDF: WellbeingMedia = {
	...COVER_IMAGE,
	id: "aa000000-0000-4000-8000-000000000003",
	kind: "PDF",
	file: `${MEDIA_HOST}/guia.pdf`,
	caption: "Guia de Hábitos Saudáveis",
	position: 3,
	size_bytes: 2_400_000,
	page_count: 8,
};

export const EXTRA_IMAGE: WellbeingMedia = {
	...COVER_IMAGE,
	id: "aa000000-0000-4000-8000-000000000004",
	file: `${MEDIA_HOST}/postura.jpg`,
	caption: "Postura para a prática",
	position: 4,
};

export const BREATHE: WellbeingModule = {
	id: "bb000000-0000-4000-8000-000000000001",
	category: MENTAL_HEALTH.id,
	title: "Respire",
	summary: "Uma técnica simples de respiração.",
	body: "A respiração consciente é uma ferramenta poderosa para acalmar a mente.",
	link_url: "",
	link_title: "",
	cover: null,
	is_published: true,
	position: 1,
	media: [COVER_IMAGE, VIDEO, PDF, EXTRA_IMAGE],
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export const BODY_AND_MIND: WellbeingModule = {
	...BREATHE,
	id: "bb000000-0000-4000-8000-000000000002",
	category: BALANCE.id,
	title: "Corpo e mente",
	summary: "Encontre o equilíbrio entre corpo e mente.",
	body: "Alongar o corpo ajuda a mente.",
	position: 2,
	media: [{ ...COVER_IMAGE, id: "aa000000-0000-4000-8000-000000000005" }],
};

export const SLEEP_WELL: WellbeingModule = {
	...BREATHE,
	id: "bb000000-0000-4000-8000-000000000003",
	title: "Durma bem",
	summary: "",
	body: "Uma boa noite de sono muda o dia.",
	position: 3,
	media: [],
};

// Capa gravada em `cover`, como o gerenciador web faz desde o iara-web `d67d3af`.
export const MODULE_COVER_URL = `${MEDIA_HOST}/covers/2026/11/pausa.jpg`;
export const LINK_URL = "https://www.youtube.com/watch?v=abc123";
export const LINK_TITLE = "Meditação guiada de 10 minutos";

/** Módulo no formato atual: capa em `cover`, link externo e uma imagem que é anexo, não capa. */
export const MINDFUL_BREAK: WellbeingModule = {
	...BREATHE,
	id: "bb000000-0000-4000-8000-000000000004",
	title: "Pausa consciente",
	summary: "Um minuto para respirar entre as aulas.",
	body: "Pare, respire e volte.",
	link_url: LINK_URL,
	link_title: LINK_TITLE,
	cover: MODULE_COVER_URL,
	position: 4,
	media: [
		{ ...EXTRA_IMAGE, id: "aa000000-0000-4000-8000-000000000006", position: 1 },
		{ ...PDF, id: "aa000000-0000-4000-8000-000000000007", position: 2 },
	],
};

export function modulePath(moduleId: string): string {
	return `/wellbeing/modules/${moduleId}/`;
}

export function pagePath(resource: "categories" | "modules", page = 1): string {
	return `/wellbeing/${resource}/?page=${page}`;
}

/** Página da lista de módulos de uma categoria, na ordem em que o app monta a query. */
export function categoryPagePath(categoryId: string, page = 1): string {
	return `/wellbeing/modules/?page=${page}&category=${categoryId}`;
}

type WellbeingData = {
	categories?: WellbeingCategory[];
	modules?: WellbeingModule[];
};

/**
 * Faz o backend de mentira responder às listas (em uma página só), à lista de cada categoria
 * (das categorias dadas e das dos módulos) e ao detalhe de cada módulo.
 */
export function serveWellbeing(
	api: FakeApi,
	{
		categories = [MENTAL_HEALTH, BALANCE],
		modules = [BREATHE, BODY_AND_MIND, SLEEP_WELL],
	}: WellbeingData = {},
): void {
	api.on("GET", pagePath("categories"), () => ({
		status: 200,
		body: { count: categories.length, next: null, results: categories },
	}));
	api.on("GET", pagePath("modules"), () => ({
		status: 200,
		body: { count: modules.length, next: null, results: modules },
	}));
	const categoryIds = new Set([
		...categories.map(({ id }) => id),
		...modules.map(({ category }) => category),
	]);
	for (const categoryId of categoryIds) {
		const categoryModules = modules.filter(
			({ category }) => category === categoryId,
		);
		api.on("GET", categoryPagePath(categoryId), () => ({
			status: 200,
			body: {
				count: categoryModules.length,
				next: null,
				results: categoryModules,
			},
		}));
	}
	for (const module of modules) {
		api.on("GET", modulePath(module.id), () => ({ status: 200, body: module }));
	}
}
