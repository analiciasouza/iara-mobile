import type { Lesson } from "@/api/schedule";

import {
	addLocalDays,
	compareInstants,
	localShortDate,
	shortTime,
	toLocal,
	toUtcWindow,
	type UtcWindow,
} from "./dates";
import { classGroupAndRoom } from "./lessons";

export type LessonOption = {
	label: string;
	value: string;
};

// Janela das opções de "Vincular a uma aula", em torno da data da atividade (decisão da usuária
// em 21 de outubro de 2026, `TODO.md` 1.5).
const OPTION_DAYS_BEFORE_ACTIVITY = 30;
const OPTION_DAYS_AFTER_ACTIVITY = 60;

const SUMMARY_SEPARATOR = " – ";
const CANCELED_MARK = "(Cancelada)";

/**
 * Disciplina, turma e sala da aula (`História – 2º Médio A • Sala 3`), como no item e no detalhe
 * da atividade. Sem turma e sem sala, sai só a disciplina.
 */
export function lessonSummary(
	lesson: Pick<Lesson, "subject" | "class_group" | "location">,
): string {
	const place = classGroupAndRoom(lesson);
	return place
		? `${lesson.subject}${SUMMARY_SEPARATOR}${place}`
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

/**
 * Janela das aulas oferecidas em "Vincular a uma aula": de 30 dias antes a 60 dias depois do dia
 * da atividade, em relógio local.
 */
export function lessonOptionsWindow(activityDay: Date): UtcWindow {
	return toUtcWindow(
		addLocalDays(activityDay, -OPTION_DAYS_BEFORE_ACTIVITY),
		addLocalDays(activityDay, OPTION_DAYS_AFTER_ACTIVITY),
	);
}

/**
 * As aulas da janela com a aula escolhida, que pode estar fora dela (a vinculada há tempo, ou a
 * que saiu da janela quando a data mudou), na ordem de início. Sem ela, a opção marcada sumiria
 * da lista.
 */
export function withChosenLesson(
	lessons: readonly Lesson[],
	chosenLesson: Lesson | null,
): Lesson[] {
	if (!chosenLesson || findLesson(lessons, chosenLesson.id)) {
		return [...lessons];
	}
	return [...lessons, chosenLesson].sort((lesson, otherLesson) =>
		compareInstants(lesson.starts_at, otherLesson.starts_at),
	);
}
