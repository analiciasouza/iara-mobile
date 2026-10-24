// TODO: mock. Este módulo reúne o que o design de Planos de Aula mostra e a API ainda não atende
// (`TODO.md` 1.3). Nada aqui chama a rede.
//
// 1. Turmas de "Selecione a turma": na API `grade` é texto livre e não há lista de turmas. A lista
//    fixa do app, ou turmas cadastradas pela instituição, ainda está em decisão.
// 2. Chips de disciplina com a contagem de planos: a busca e o filtro por disciplina já são feitos
//    pela API, mas ela não informa quais disciplinas existem nem quantos planos cada uma tem.
import type { LessonPlan } from "@/api/lesson-plans";

const MOCKED_CLASS_OPTIONS: readonly string[] = [
	"1º ano Ensino Médio",
	"2º ano Ensino Médio",
	"3º ano Ensino Médio",
];

/** Opções de "Selecione a turma". Na API `grade` é texto livre e não há lista de turmas. */
export function mockedClassOptions(): readonly string[] {
	return MOCKED_CLASS_OPTIONS;
}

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
