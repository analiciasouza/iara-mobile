// Toda chave de cache do app nasce aqui: chave escrita na tela é cache que a mutação não invalida.
// As chaves de detalhe começam pela chave da lista para a invalidação da lista alcançar os dois.
export const queryKeys = {
	me: ["me"] as const,
	// Prefixo de toda chave de aula: é o que as mutações de aula invalidam.
	lessonsAll: ["lessons"] as const,
	lessons: (startsAfter: string, startsBefore: string) =>
		["lessons", startsAfter, startsBefore] as const,
	// Todas as aulas, sem janela: a listagem ainda não aceita `starts_after` e `starts_before`
	// (`TODO.md` 1.4). Quando aceitar, quem lista passa a usar `lessons`, com a janela na chave.
	lessonsList: ["lessons", "list"] as const,
	// O segmento fixo separa o detalhe da lista e da janela, que também têm a chave em texto.
	lesson: (id: string) => ["lessons", "detail", id] as const,
	// Prefixo de toda chave de atividade: é o que as mutações de atividade invalidam.
	activitiesAll: ["activities"] as const,
	// Todas as atividades, de todas as páginas: o filtro "Com aula" / "Avulsas" é feito no app
	// enquanto a listagem não o aceita (`TODO.md` 1.5).
	activitiesList: ["activities", "list"] as const,
	activity: (id: string) => ["activities", "detail", id] as const,
	lessonPlans: ["lesson-plans"] as const,
	// A lista é uma busca só, que acumula as páginas já pedidas: por isso a página não entra na
	// chave. O segmento fixo a separa de quem usar `lessonPlans` para outra leitura da lista.
	lessonPlansList: ["lesson-plans", "list"] as const,
	// Todos os planos, de todas as páginas, para quem precisa da lista completa: as opções de
	// vínculo da aula e o título do plano vinculado.
	lessonPlansAll: ["lesson-plans", "all"] as const,
	lessonPlan: (id: string) => ["lesson-plans", id] as const,
	wellbeingCategories: ["wellbeing", "categories"] as const,
	wellbeingModules: ["wellbeing", "modules"] as const,
	wellbeingModule: (id: string) => ["wellbeing", "modules", id] as const,
};
