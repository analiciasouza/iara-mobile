// TODO: mock. Este módulo reúne o que o design de Minhas Aulas mostra e a API ainda não atende
// (`TODO.md` 1.4). Nada aqui chama a rede: listar, detalhar, criar e alterar a aula são reais e
// ficam em `src/api/schedule.ts`.
//
// 1. Filtro do dia: `GET /schedule/lessons/` não aceita `starts_after` e `starts_before`.
// 2. Tema do card (chip): a aula não tem campo de tema.
// 3. `title` do `POST`: obrigatório na API e sem campo no design.
// 4. Total de aulas da semana na Agenda: sem a janela, não há `count` da semana.
import type { LessonPlan } from "@/api/lesson-plans";
import { type Lesson, useLessons } from "@/api/schedule";
import {
	compareInstants,
	isWithinUtcWindow,
	type UtcWindow,
} from "@/lib/dates";
import { lessonPlanTitle } from "@/lib/lesson-plan-options";

/**
 * Aulas que começam dentro da janela, da mais cedo para a mais tarde: o recorte que o backend
 * fará quando a listagem aceitar a janela.
 */
export function mockedLessonsInWindow(
	lessons: readonly Lesson[],
	window: UtcWindow,
): Lesson[] {
	return lessons
		.filter((lesson) => isWithinUtcWindow(lesson.starts_at, window))
		.sort((lesson, otherLesson) =>
			compareInstants(lesson.starts_at, otherLesson.starts_at),
		);
}

/**
 * Aulas da janela, no formato do hook que vai pedir a janela à API (§7.2 da arquitetura).
 * TODO: a janela ainda não vai para a rede (`TODO.md` 1.4, `starts_after` e `starts_before`): o
 * app carrega todas as aulas e o recorte é feito aqui. Quando o schema tiver os parâmetros, este
 * hook sai e a tela passa a chamar o de `src/api/schedule.ts` com a mesma janela.
 */
export function useLessonsInWindow(window: UtcWindow) {
	return useLessons((lessons) => mockedLessonsInWindow(lessons, window));
}

/**
 * Total do resumo da Agenda ("Você possui o total de N aulas programadas para essa semana"): as
 * aulas recebidas, menos as canceladas, que não estão mais programadas.
 * TODO: a listagem não aceita a janela da semana (`TODO.md` 1.4), e por isso o app conta as aulas
 * já recortadas. Quando houver a janela, o `count` da resposta da semana só vai bater com este
 * número se a API também filtrar por status (deixar as canceladas de fora); sem esse filtro, o app
 * continua contando aqui.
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
