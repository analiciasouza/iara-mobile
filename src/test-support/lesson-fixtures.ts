// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Aulas no formato do schema, um relógio parado e um atalho para o backend de mentira.
import type { Lesson } from "@/api/schedule";
import {
	compareInstants,
	isWithinUtcWindow,
	toUtcIso,
	toUtcWindow,
	type UtcWindow,
} from "@/lib/dates";

import {
	errorResponse,
	type FakeApi,
	type FakeApiRequest,
	queryParamsOf,
} from "./fake-api";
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
	location: "Sala 14",
	class_group: "3º Médio B",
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
	location: "Sala 3",
	class_group: "2º Médio A",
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
	location: "Laboratório",
	class_group: "1º Médio C",
	is_canceled: true,
};

export const LESSONS_PATH = "/schedule/lessons/";

/** Janela de um dia inteiro, a `daysFromToday` dias de `NOW`, como a tela pede à API. */
export function dayWindow(daysFromToday = 0): UtcWindow {
	return toUtcWindow(localDay(daysFromToday), localDay(daysFromToday));
}

const DAYS_IN_A_WEEK = 7;

/**
 * Janela de uma semana da Agenda, de segunda a domingo, a `weeksFromThis` semanas da de `NOW`
 * (que é uma segunda-feira).
 */
export function weekWindow(weeksFromThis = 0): UtcWindow {
	const monday = weeksFromThis * DAYS_IN_A_WEEK;
	return toUtcWindow(localDay(monday), localDay(monday + DAYS_IN_A_WEEK - 1));
}

/**
 * Caminho de uma página da listagem de aulas da janela, com a query na ordem em que o app a
 * monta: página, início e fim.
 */
export function lessonsPagePath(window: UtcWindow, page = 1): string {
	const startsAfter = encodeURIComponent(window.startsAfter);
	const startsBefore = encodeURIComponent(window.startsBefore);
	return `${LESSONS_PATH}?page=${page}&starts_after=${startsAfter}&starts_before=${startsBefore}`;
}

export function lessonPath(lessonId: string): string {
	return `${LESSONS_PATH}${lessonId}/`;
}

/** Pedidos da listagem de aulas, de qualquer janela e página, na ordem de chegada. */
export function lessonListRequests(api: FakeApi): FakeApiRequest[] {
	return api.requestsToAnyQuery("GET", LESSONS_PATH);
}

/** A janela de cada pedido da listagem de aulas, na ordem de chegada. */
export function requestedLessonWindows(api: FakeApi): UtcWindow[] {
	return lessonListRequests(api).map((request) => {
		const query = queryParamsOf(request);
		return {
			startsAfter: query.starts_after,
			startsBefore: query.starts_before,
		};
	});
}

type PageOptions = {
	// Número da página seguinte; sem ele, esta é a última.
	nextPage?: number;
};

export function lessonsPage(lessons: Lesson[], { nextPage }: PageOptions = {}) {
	return {
		count: lessons.length,
		next: nextPage ? `${API_HOST}${LESSONS_PATH}?page=${nextPage}` : null,
		previous: null,
		results: lessons,
	};
}

const MISSING_WINDOW_RESPONSE = errorResponse(
	400,
	"VALIDATION",
	"Informe a janela de datas.",
	{ starts_after: ["Obrigatório."], starts_before: ["Obrigatório."] },
);

/**
 * Faz o backend de mentira responder à listagem de aulas, em uma página só, e ao detalhe de cada
 * uma delas. Como o backend, a listagem exige a janela, devolve só as aulas que começam dentro
 * dela, com os dois limites incluídos, e as ordena pelo início.
 */
export function serveLessons(
	api: FakeApi,
	lessons: Lesson[] = [PHILOSOPHY, SOCIOLOGY, HISTORY, CANCELED_BIOLOGY],
): void {
	api.onAnyQuery("GET", LESSONS_PATH, (request) => {
		const { starts_after: startsAfter, starts_before: startsBefore } =
			queryParamsOf(request);
		if (!startsAfter || !startsBefore) {
			return MISSING_WINDOW_RESPONSE;
		}
		const inWindow = lessons
			.filter((lesson) =>
				isWithinUtcWindow(lesson.starts_at, { startsAfter, startsBefore }),
			)
			.sort((lesson, otherLesson) =>
				compareInstants(lesson.starts_at, otherLesson.starts_at),
			);
		return { status: 200, body: lessonsPage(inWindow) };
	});
	for (const lesson of lessons) {
		api.on("GET", lessonPath(lesson.id), () => ({ status: 200, body: lesson }));
	}
}
