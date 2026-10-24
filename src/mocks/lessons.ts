// TODO: mock. Este módulo reúne o que o design de Minhas Aulas mostra e a API ainda não atende
// (`TODO.md` 1.4). Nada aqui chama a rede: listar por janela, detalhar, criar e alterar a aula são
// reais e ficam em `src/api/schedule.ts`.
//
// 1. Total de aulas da semana na Agenda: o `count` da listagem inclui as canceladas.
// 2. Tema do card (chip): a aula não tem campo de tema.
// 3. `title` do `POST`: obrigatório na API e sem campo no design.
import type { LessonPlan } from "@/api/lesson-plans";
import type { Lesson } from "@/api/schedule";
import { lessonPlanTitle } from "@/lib/lesson-plan-options";

/**
 * Total do resumo da Agenda ("Você possui o total de N aulas programadas para essa semana"): as
 * aulas recebidas, menos as canceladas, que não estão mais programadas.
 * TODO: o `count` da listagem da semana inclui as canceladas (`TODO.md` 1.4), e por isso o app
 * conta aqui, sobre as aulas da janela. O `count` só substitui este número se a API também
 * filtrar por status (deixar as canceladas de fora).
 */
export function mockedScheduledLessonCount(
	lessons: readonly Pick<Lesson, "is_canceled">[],
): number {
	return lessons.filter((lesson) => !lesson.is_canceled).length;
}

/**
 * Tema da aula, o chip do card.
 * TODO: a aula não tem tema (`TODO.md` 1.4, "Tema da aula"). Por decisão da usuária em 13 de
 * outubro de 2026, o chip mostra o título do plano vinculado, lido dos planos já carregados.
 * `null` (sem chip) na aula sem plano ou com um plano que não está na lista.
 */
export function mockedLessonTopic(
	lesson: Pick<Lesson, "lesson_plan">,
	plans: readonly LessonPlan[],
): string | null {
	return lessonPlanTitle(plans, lesson.lesson_plan);
}

/**
 * `title` enviado no `POST /schedule/lessons/`.
 * TODO: o campo é obrigatório na API e o design não o pergunta (`TODO.md` 1.4, "`title` é
 * obrigatório"). Por decisão da usuária em 13 de outubro de 2026, ele repete o nome da
 * disciplina até o backend torná-lo opcional ou derivá-lo.
 */
export function mockedLessonTitle(subject: string): string {
	return subject.trim();
}
