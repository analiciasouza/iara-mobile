import {
	hashKey,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import { apiRequest } from "./client";
import { fetchAllPages } from "./pagination";
import { queryKeys } from "./query-keys";
import type { components } from "./types.gen";

export type Lesson = components["schemas"]["Lesson"];
export type NewLesson = components["schemas"]["LessonCreate"];
export type LessonChanges = components["schemas"]["PatchedLessonUpdate"];

export type LessonUpdate = {
	id: string;
	changes: LessonChanges;
};

export type Activity = components["schemas"]["Activity"];
export type NewActivity = components["schemas"]["ActivityCreate"];
export type ActivityChanges = components["schemas"]["PatchedActivityUpdate"];

export type ActivityUpdate = {
	id: string;
	changes: ActivityChanges;
};

// `GET /schedule/lessons/` só aceita `page` e `page_size`: os parâmetros `starts_after` e
// `starts_before` da arquitetura (§7.2) não estão no schema (`TODO.md` 1.4). Por decisão da
// usuária em 13 de outubro de 2026, o app busca todas as páginas e recorta o dia na tela, pelo
// mock de `src/mocks/lessons.ts`. Quando o schema tiver a janela, esta função passa a recebê-la.
export function fetchLessons(): Promise<Lesson[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/schedule/lessons/", { query: { page } }),
	);
}

export function fetchLesson(id: string): Promise<Lesson> {
	return apiRequest("get", "/schedule/lessons/{id}/", { pathParams: { id } });
}

// A resposta repete o corpo enviado, sem `id` (`TODO.md` 1.4): quem cria não tem como abrir a
// aula criada, e por isso nada é devolvido.
export async function createLesson(lesson: NewLesson): Promise<void> {
	await apiRequest("post", "/schedule/lessons/", { body: lesson });
}

// A resposta só repete os campos alterados: a aula atualizada chega pela nova busca que a
// invalidação dispara.
export async function updateLesson({
	id,
	changes,
}: LessonUpdate): Promise<void> {
	await apiRequest("patch", "/schedule/lessons/{id}/", {
		pathParams: { id },
		body: changes,
	});
}

/**
 * Todas as aulas. `select` recorta o que a tela mostra sem mudar o que fica em cache: é por ele
 * que o filtro do dia entra enquanto a API não filtra.
 */
export function useLessons<Selected = Lesson[]>(
	select?: (lessons: Lesson[]) => Selected,
) {
	return useQuery({
		queryKey: queryKeys.lessonsList,
		queryFn: fetchLessons,
		select,
	});
}

export function useLesson(id: string) {
	const queryClient = useQueryClient();

	return useQuery({
		queryKey: queryKeys.lesson(id),
		queryFn: () => fetchLesson(id),
		// A listagem devolve a aula inteira (mesmo tipo do detalhe): quem vem da lista abre o
		// detalhe na hora, e sem rede. A idade do dado é a da lista, para ele ser atualizado no
		// prazo normal.
		initialData: () =>
			queryClient
				.getQueryData<Lesson[]>(queryKeys.lessonsList)
				?.find((lesson) => lesson.id === id),
		initialDataUpdatedAt: () =>
			queryClient.getQueryState(queryKeys.lessonsList)?.dataUpdatedAt,
	});
}

export function useCreateLesson() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createLesson,
		// A mutação só termina depois da nova busca: quem volta para a lista já a vê atualizada.
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: queryKeys.lessonsAll }),
	});
}

/**
 * Altera uma aula. Serve a edição, a troca e a retirada do plano (`lesson_plan_id`) e o
 * cancelamento (`is_canceled`).
 */
export function useUpdateLesson() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateLesson,
		// A chave é prefixo da lista e de todo detalhe: tudo o que mostra a aula é buscado de novo
		// antes de a mutação terminar.
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: queryKeys.lessonsAll }),
	});
}

// `GET /schedule/activities/` só aceita `page` e `page_size`: o filtro "Com aula" / "Avulsas" do
// design não existe na API (`TODO.md` 1.5). O app busca todas as páginas e filtra na tela, pelo
// mock de `src/mocks/activities.ts`.
export function fetchActivities(): Promise<Activity[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/schedule/activities/", { query: { page } }),
	);
}

export function fetchActivity(id: string): Promise<Activity> {
	return apiRequest("get", "/schedule/activities/{id}/", {
		pathParams: { id },
	});
}

// A resposta repete o corpo enviado, sem `id`: quem cria não tem como abrir a atividade criada,
// e por isso nada é devolvido.
export async function createActivity(activity: NewActivity): Promise<void> {
	await apiRequest("post", "/schedule/activities/", { body: activity });
}

// A resposta só repete os campos alterados: a atividade atualizada chega pela nova busca que a
// invalidação dispara.
export async function updateActivity({
	id,
	changes,
}: ActivityUpdate): Promise<void> {
	await apiRequest("patch", "/schedule/activities/{id}/", {
		pathParams: { id },
		body: changes,
	});
}

export async function deleteActivity(id: string): Promise<void> {
	await apiRequest("delete", "/schedule/activities/{id}/", {
		pathParams: { id },
	});
}

/** Todas as atividades, de todas as páginas, na ordem em que a API as devolve. */
export function useActivities() {
	return useQuery({
		queryKey: queryKeys.activitiesList,
		queryFn: fetchActivities,
	});
}

export function useActivity(id: string) {
	const queryClient = useQueryClient();

	return useQuery({
		queryKey: queryKeys.activity(id),
		queryFn: () => fetchActivity(id),
		// A listagem devolve a atividade inteira (mesmo tipo do detalhe): quem vem da lista abre o
		// detalhe na hora, e sem rede. A atividade que não está na lista é buscada pelo id.
		initialData: () =>
			queryClient
				.getQueryData<Activity[]>(queryKeys.activitiesList)
				?.find((activity) => activity.id === id),
		initialDataUpdatedAt: () =>
			queryClient.getQueryState(queryKeys.activitiesList)?.dataUpdatedAt,
	});
}

export function useCreateActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createActivity,
		// A mutação só termina depois da nova busca: quem volta para a lista já a vê atualizada.
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll }),
	});
}

/**
 * Altera uma atividade. Serve a edição e também concluir e desfazer a conclusão (`is_done`).
 */
export function useUpdateActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateActivity,
		// A chave é prefixo da lista e de todo detalhe: tudo o que mostra a atividade é buscado de
		// novo antes de a mutação terminar.
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: queryKeys.activitiesAll }),
	});
}

export function useDeleteActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteActivity,
		// Tudo o que mostra atividades é buscado de novo, menos o detalhe da excluída: a tela dele
		// está saindo, e a busca só traria um "não encontrado" para ela.
		onSuccess: (_response, id) => {
			const deletedHash = hashKey(queryKeys.activity(id));
			return queryClient.invalidateQueries({
				queryKey: queryKeys.activitiesAll,
				predicate: (query) => query.queryHash !== deletedHash,
			});
		},
	});
}
