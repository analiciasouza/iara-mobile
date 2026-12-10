// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Atividades no formato do schema e um atalho para o backend de mentira.
import type { Activity } from "@/api/schedule";

import type { FakeApi } from "./fake-api";
import { HISTORY, instantAt, PHILOSOPHY } from "./lesson-fixtures";

const TIMESTAMP = "2026-09-01T12:00:00Z";
const API_HOST = "http://192.168.0.10:8000/api/v1";

/** Atividade de hoje, às 10h, vinculada à aula de História e ainda não concluída. */
export const READING: Activity = {
	id: "aa000000-0000-4000-8000-000000000001",
	lesson: HISTORY.id,
	title: "Leitura Cap. 4",
	description:
		"Ler o capítulo 4 do livro e responder às questões da página 45.",
	starts_at: instantAt(0, 10, 0),
	is_done: false,
	reminder_enabled: true,
	reminder_lead_minutes: 30,
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

/** Atividade de hoje, às 14h, vinculada à aula de Filosofia e já concluída. */
export const EXERCISES: Activity = {
	...READING,
	id: "aa000000-0000-4000-8000-000000000002",
	lesson: PHILOSOPHY.id,
	title: "Exercícios de ética",
	description: "Lista de exercícios sobre o debate da aula.",
	starts_at: instantAt(0, 14, 0),
	is_done: true,
};

/** Atividade avulsa de amanhã, às 16h. */
export const PARENTS_MEETING: Activity = {
	...READING,
	id: "aa000000-0000-4000-8000-000000000003",
	lesson: null,
	title: "Reunião de pais",
	description: "Reunião com os responsáveis da turma.",
	starts_at: instantAt(1, 16, 0),
};

export const ACTIVITIES_PATH = "/schedule/activities/";

export function activitiesPagePath(page = 1): string {
	return `${ACTIVITIES_PATH}?page=${page}`;
}

/**
 * Página da lista filtrada por "Com aula" (`hasLesson` verdadeiro) ou "Avulsas" (falso), como o
 * app pede à API.
 */
export function filteredActivitiesPagePath(
	hasLesson: boolean,
	page = 1,
): string {
	return `${activitiesPagePath(page)}&has_lesson=${hasLesson}`;
}

export function activityPath(activityId: string): string {
	return `${ACTIVITIES_PATH}${activityId}/`;
}

type PageOptions = {
	// Número da página seguinte; sem ele, esta é a última.
	nextPage?: number;
};

export function activitiesPage(
	activities: Activity[],
	{ nextPage }: PageOptions = {},
) {
	return {
		count: activities.length,
		next: nextPage ? `${API_HOST}${activitiesPagePath(nextPage)}` : null,
		previous: null,
		results: activities,
	};
}

/**
 * Faz o backend de mentira responder à lista de atividades, em uma página só, sem filtro e com
 * cada filtro de `has_lesson`, e ao detalhe de cada uma delas.
 */
export function serveActivities(
	api: FakeApi,
	activities: Activity[] = [READING, EXERCISES, PARENTS_MEETING],
): void {
	api.on("GET", activitiesPagePath(), () => ({
		status: 200,
		body: activitiesPage(activities),
	}));
	for (const hasLesson of [true, false]) {
		api.on("GET", filteredActivitiesPagePath(hasLesson), () => ({
			status: 200,
			body: activitiesPage(
				activities.filter(({ lesson }) => (lesson !== null) === hasLesson),
			),
		}));
	}
	for (const activity of activities) {
		api.on("GET", activityPath(activity.id), () => ({
			status: 200,
			body: activity,
		}));
	}
}
