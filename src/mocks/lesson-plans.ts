// TODO: mock. Este módulo reúne o que o design de Planos de Aula mostra e a API ainda não atende
// (`TODO.md` 1.3). Nada aqui chama a rede.
//
// 1. Chips de disciplina com a contagem de planos: a busca e o filtro por disciplina já são feitos
//    pela API, mas ela não informa quais disciplinas existem nem quantos planos cada uma tem.
import type { LessonPlan } from "@/api/lesson-plans";

export type MockedSubjectFilter = {
	subject: string;
	planCount: number;
};

/**
 * Chips de disciplina, com a contagem de cada uma. Saem dos planos já carregados da lista sem
 * filtro, e não do total do backend: com a lista em mais de uma página, a contagem é só do que já
 * chegou.
 */
export function mockedSubjectFilters(
	plans: readonly LessonPlan[],
): MockedSubjectFilter[] {
	const planCountBySubject = new Map<string, number>();
	for (const { subject } of plans) {
		planCountBySubject.set(subject, (planCountBySubject.get(subject) ?? 0) + 1);
	}
	return [...planCountBySubject].map(([subject, planCount]) => ({
		subject,
		planCount,
	}));
}
