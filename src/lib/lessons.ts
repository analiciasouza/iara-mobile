import type { LessonPlan } from "@/api/lesson-plans";
import type { Lesson } from "@/api/schedule";

import { lessonPlanTitle } from "./lesson-plan-options";

// Separador entre a turma e a sala, como no design ("3º Médio B • Sala 14").
const CLASS_GROUP_ROOM_SEPARATOR = " • ";

/**
 * Turma e sala da aula, como o design as mostra ("3º Médio B • Sala 14"). Parte vazia não entra:
 * sem sala, só a turma; sem turma, só a sala; sem as duas, texto vazio.
 */
export function classGroupAndRoom(
	lesson: Pick<Lesson, "class_group" | "location">,
): string {
	return [lesson.class_group, lesson.location]
		.filter((part) => part !== "")
		.join(CLASS_GROUP_ROOM_SEPARATOR);
}

/**
 * Tema da aula, o chip do card: o título do plano vinculado, lido dos planos já carregados (a aula
 * não tem campo de tema; regra da usuária, definitiva desde 21 de outubro de 2026). `null` (sem
 * chip) na aula sem plano ou com um plano que não está na lista.
 */
export function lessonTopic(
	lesson: Pick<Lesson, "lesson_plan">,
	plans: readonly LessonPlan[],
): string | null {
	return lessonPlanTitle(plans, lesson.lesson_plan);
}

/**
 * Total de aulas programadas ("Você possui o total de N aulas programadas para essa semana"): as
 * aulas recebidas, menos as canceladas. Contado no app porque o `count` da listagem inclui as
 * canceladas.
 */
export function scheduledLessonCount(
	lessons: readonly Pick<Lesson, "is_canceled">[],
): number {
	return lessons.filter((lesson) => !lesson.is_canceled).length;
}
