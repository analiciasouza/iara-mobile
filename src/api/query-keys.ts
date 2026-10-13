// Toda chave de cache do app nasce aqui: chave escrita na tela é cache que a mutação não invalida.
// As chaves de detalhe começam pela chave da lista para a invalidação da lista alcançar os dois.
export const queryKeys = {
	me: ["me"] as const,
	lessons: (startsAfter: string, startsBefore: string) =>
		["lessons", startsAfter, startsBefore] as const,
	lessonPlans: ["lesson-plans"] as const,
	// A lista é uma busca só, que acumula as páginas já pedidas: por isso a página não entra na
	// chave. O segmento fixo a separa de quem usar `lessonPlans` para outra leitura da lista.
	lessonPlansList: ["lesson-plans", "list"] as const,
	lessonPlan: (id: string) => ["lesson-plans", id] as const,
	wellbeingCategories: ["wellbeing", "categories"] as const,
	wellbeingModules: ["wellbeing", "modules"] as const,
	wellbeingModule: (id: string) => ["wellbeing", "modules", id] as const,
};
