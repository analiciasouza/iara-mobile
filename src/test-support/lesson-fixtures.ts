// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Aulas no formato do schema, um relógio parado e um atalho para o backend de mentira.
import type { Lesson } from "@/api/schedule";
import { toUtcIso } from "@/lib/dates";

import type { FakeApi } from "./fake-api";
import { COLD_WAR, ETHICS } from "./lesson-plan-fixtures";

const TIMESTAMP = "2026-09-01T12:00:00Z";
const API_HOST = "http://192.168.0.10:8000/api/v1";

const YEAR = 2026;
const SEPTEMBER = 8;
const TODAY_DAY_OF_MONTH = 14;

/**
 * "Agora" dos testes de aula, em relógio local: segunda-feira, 14 de setembro de 2026, 10h. Os
 * horários são montados em relógio local e convertidos pelo fuso da máquina, para o que a tela
 * mostra ser o mesmo em qualquer fuso em que o teste rode.
 */
export const NOW = new Date(YEAR, SEPTEMBER, TODAY_DAY_OF_MONTH, 10, 0);

/** Dia, em relógio local, a `daysFromToday` dias de `NOW` (0h). */
export function localDay(daysFromToday = 0): Date {
	return new Date(YEAR, SEPTEMBER, TODAY_DAY_OF_MONTH + daysFromToday);
}

/** Instante UTC do horário de relógio local a `daysFromToday` dias de `NOW`. */
export function instantAt(
	daysFromToday: number,
	hours: number,
	minutes = 0,
): string {
	return toUtcIso(
		new Date(
			YEAR,
			SEPTEMBER,
			TODAY_DAY_OF_MONTH + daysFromToday,
			hours,
			minutes,
		),
	);
}

// Tudo o que não é a data continua real: as esperas dos testes e do TanStack Query dependem
// dos temporizadores de verdade.
const REAL_TIMER_APIS = [
	"hrtime",
	"nextTick",
	"performance",
	"queueMicrotask",
	"requestAnimationFrame",
	"cancelAnimationFrame",
	"requestIdleCallback",
	"cancelIdleCallback",
	"setImmediate",
	"clearImmediate",
	"setInterval",
	"clearInterval",
	"setTimeout",
	"clearTimeout",
] as const;

/** Para a data do sistema em `now`, sem mexer nos temporizadores. Desfaz com `jest.useRealTimers()`. */
export function freezeDateAt(now: Date = NOW): void {
	jest.useFakeTimers({ now, doNotFake: [...REAL_TIMER_APIS] });
}

export const PHILOSOPHY: Lesson = {
	id: "ee000000-0000-4000-8000-000000000001",
	lesson_plan: ETHICS.id,
	title: "Ética em debate",
	subject: "Filosofia",
	starts_at: instantAt(0, 7, 30),
	ends_at: instantAt(0, 9, 10),
	location: "3º Médio B • Sala 14",
	is_canceled: false,
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export const SOCIOLOGY: Lesson = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-000000000002",
	lesson_plan: COLD_WAR.id,
	title: "Guerra Fria",
	subject: "Sociologia",
	starts_at: instantAt(1, 7, 30),
	ends_at: instantAt(1, 9, 10),
};

/** Aula de hoje sem plano de aula vinculado. */
export const HISTORY: Lesson = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-000000000003",
	lesson_plan: null,
	title: "Brasil Colônia",
	subject: "História",
	starts_at: instantAt(0, 10, 0),
	ends_at: instantAt(0, 10, 50),
	location: "2º Médio A • Sala 3",
};

/** Aula de hoje já cancelada. */
export const CANCELED_BIOLOGY: Lesson = {
	...PHILOSOPHY,
	id: "ee000000-0000-4000-8000-000000000004",
	lesson_plan: null,
	title: "A célula",
	subject: "Biologia",
	starts_at: instantAt(0, 13, 0),
	ends_at: instantAt(0, 13, 50),
	location: "1º Médio C • Laboratório",
	is_canceled: true,
};

export const LESSONS_PATH = "/schedule/lessons/";

export function lessonsPagePath(page = 1): string {
	return `${LESSONS_PATH}?page=${page}`;
}

export function lessonPath(lessonId: string): string {
	return `${LESSONS_PATH}${lessonId}/`;
}

type PageOptions = {
	// Número da página seguinte; sem ele, esta é a última.
	nextPage?: number;
};

export function lessonsPage(lessons: Lesson[], { nextPage }: PageOptions = {}) {
	return {
		count: lessons.length,
		next: nextPage ? `${API_HOST}${lessonsPagePath(nextPage)}` : null,
		previous: null,
		results: lessons,
	};
}

/**
 * Faz o backend de mentira responder à lista de aulas, em uma página só, e ao detalhe de cada
 * uma delas.
 */
export function serveLessons(
	api: FakeApi,
	lessons: Lesson[] = [PHILOSOPHY, SOCIOLOGY, HISTORY, CANCELED_BIOLOGY],
): void {
	api.on("GET", lessonsPagePath(), () => ({
		status: 200,
		body: lessonsPage(lessons),
	}));
	for (const lesson of lessons) {
		api.on("GET", lessonPath(lesson.id), () => ({ status: 200, body: lesson }));
	}
}
