import type { Activity, Lesson } from "@/api/schedule";

import { findLesson, lessonSummary } from "./lesson-options";

export const WITH_LESSON_LABEL = "Com aula";
export const STANDALONE_LABEL = "Avulsa";
const UNAVAILABLE_LESSON_TEXT = "Aula indisponível";

/**
 * Tipo da atividade, o chip do detalhe. Não é campo da API: decorre de haver aula vinculada.
 */
export function activityTypeLabel(lessonId: string | null): string {
	return lessonId === null ? STANDALONE_LABEL : WITH_LESSON_LABEL;
}

/**
 * Linha abaixo do título da atividade: disciplina e turma da aula vinculada, "Avulsa" sem aula,
 * ou "Aula indisponível" quando a aula vinculada não está entre as carregadas.
 */
export function activityLessonText(
	lessonId: string | null,
	lessons: readonly Lesson[],
): string {
	if (lessonId === null) {
		return STANDALONE_LABEL;
	}
	const lesson = findLesson(lessons, lessonId);
	return lesson ? lessonSummary(lesson) : UNAVAILABLE_LESSON_TEXT;
}

/** Ids das aulas vinculadas às atividades, sem repetição, na ordem em que aparecem. */
export function linkedLessonIds(
	activities: readonly Pick<Activity, "lesson">[],
): string[] {
	const ids = activities.flatMap(({ lesson }) =>
		lesson === null ? [] : [lesson],
	);
	return [...new Set(ids)];
}
