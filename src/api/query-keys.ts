import type { UtcWindow } from "@/lib/dates";

import type { LessonPlanListFilters } from "./lesson-plans";
import type { ActivityFilter } from "./schedule";

// Toda chave de cache do app nasce aqui: chave escrita na tela é cache que a mutação não invalida.
// As chaves de detalhe começam pela chave da lista para a invalidação da lista alcançar os dois.
export const queryKeys = {
	me: ["me"] as const,
	// Prefixo de toda chave de aula (janelas e detalhe). Nenhuma mutação o invalida: criar e editar
	// gravam o detalhe e invalidam só `lessonWindows`, e não há exclusão de aula (`TODO.md` 2.9).
	lessonsAll: ["lessons"] as const,
	// Prefixo das listas de aulas por janela de datas: é por ele que o detalhe procura a aula já
	// carregada em qualquer janela.
	lessonWindows: ["lessons", "window"] as const,
	// A janela vai na chave: cada dia, semana ou intervalo pedido à API tem o próprio cache.
	lessonsInWindow: ({ startsAfter, startsBefore }: UtcWindow) =>
		["lessons", "window", startsAfter, startsBefore] as const,
	// O segmento fixo separa o detalhe das janelas, que também têm a chave em texto.
	lesson: (id: string) => ["lessons", "detail", id] as const,
	// Prefixo de toda chave de atividade: é o que as mutações de atividade invalidam.
	activitiesAll: ["activities"] as const,
	// Prefixo das listas de atividades: é por ele que o detalhe procura a atividade já carregada
	// em qualquer filtro, e o que a criação e a edição invalidam.
	activityLists: ["activities", "list"] as const,
	// O filtro "Todas" / "Com aula" / "Avulsas" vai na chave: cada um é uma busca própria à API.
	activitiesList: (filter: ActivityFilter) =>
		["activities", "list", filter] as const,
	activity: (id: string) => ["activities", "detail", id] as const,
	lessonPlans: ["lesson-plans"] as const,
	// A lista é uma busca só, que acumula as páginas já pedidas: por isso a página não entra na
	// chave. O segmento fixo a separa de quem usar `lessonPlans` para outra leitura da lista.
	lessonPlansList: ["lesson-plans", "list"] as const,
	// Lista com busca por título ou filtro por disciplina: cada combinação tem o próprio cache, sob
	// o prefixo da lista, para a invalidação da lista alcançar todas. Sem filtro, é a lista inteira.
	lessonPlansListWith: ({ search, subject }: LessonPlanListFilters) =>
		search || subject
			? (["lesson-plans", "list", search ?? null, subject ?? null] as const)
			: (["lesson-plans", "list"] as const),
	// Todos os planos, de todas as páginas, para quem precisa da lista completa: as opções de
	// vínculo da aula e o título do plano vinculado.
	lessonPlansAll: ["lesson-plans", "all"] as const,
	lessonPlan: (id: string) => ["lesson-plans", id] as const,
	wellbeingCategories: ["wellbeing", "categories"] as const,
	// Prefixo de toda chave de módulo de bem-estar (listas e detalhe).
	wellbeingModules: ["wellbeing", "modules"] as const,
	// Prefixo das listas de módulos: é por ele que o detalhe procura o módulo já carregado em
	// qualquer categoria.
	wellbeingModuleLists: ["wellbeing", "modules", "list"] as const,
	// A categoria vai na chave: cada chip é uma busca própria à API. `null` é "Todos", sem filtro.
	wellbeingModulesList: (categoryId: string | null) =>
		["wellbeing", "modules", "list", categoryId] as const,
	// O segmento fixo separa o detalhe das listas, que também têm um texto no fim da chave.
	wellbeingModule: (id: string) =>
		["wellbeing", "modules", "detail", id] as const,
	// Prefixo dos resumos de "Atividade do dia": é o que as mutações de plano, aula e atividade
	// invalidam, porque mudam os números.
	dailySummaries: ["reports", "daily-summary"] as const,
	// A janela vai na chave: cada dia tem o próprio resumo.
	dailySummary: ({ startsAfter, startsBefore }: UtcWindow) =>
		["reports", "daily-summary", startsAfter, startsBefore] as const,
	// A lista é uma busca só, que acumula as páginas já pedidas: por isso a página não entra na chave.
	notifications: ["notifications"] as const,
};
