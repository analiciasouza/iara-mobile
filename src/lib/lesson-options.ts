import type { Lesson } from "@/api/schedule";

import { localShortDate, shortTime, toLocal } from "./dates";

export type LessonOption = {
	label: string;
	value: string;
};

const SUMMARY_SEPARATOR = " – ";
const CANCELED_MARK = "(Cancelada)";

/**
 * Disciplina e turma da aula (`História – 2º Médio A`), como no item e no detalhe da atividade.
 * A turma fica em `location`, onde o formulário de aula a grava (`TODO.md` 1.4); vazia, sai só a
 * disciplina.
 */
export function lessonSummary(
	lesson: Pick<Lesson, "subject" | "location">,
): string {
	return lesson.location
		? `${lesson.subject}${SUMMARY_SEPARATOR}${lesson.location}`
		: lesson.subject;
}

// Disciplina e turma se repetem toda semana: o dia e o horário é que distinguem uma aula da outra.
function optionLabel(lesson: Lesson): string {
	const when = `${localShortDate(toLocal(lesson.starts_at))}, ${shortTime(lesson.starts_at)}`;
	const label = `${lessonSummary(lesson)}, ${when}`;
	return lesson.is_canceled ? `${label} ${CANCELED_MARK}` : label;
}

/**
 * Aulas como opções de "Vincular a uma aula", na ordem em que a API as devolve. A aula cancelada
 * continua na lista, com a marca no texto, para a atividade já vinculada a ela aparecer escolhida.
 */
export function lessonOptions(lessons: readonly Lesson[]): LessonOption[] {
	return lessons.map((lesson) => ({
		label: optionLabel(lesson),
		value: lesson.id,
	}));
}

/** A aula vinculada, lida das aulas já carregadas; `null` sem vínculo ou fora da lista. */
export function findLesson(
	lessons: readonly Lesson[],
	lessonId: string | null,
): Lesson | null {
	return lessons.find((lesson) => lesson.id === lessonId) ?? null;
}
