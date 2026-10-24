import {
	hashKey,
	keepPreviousData,
	type QueryClient,
	queryOptions,
	useMutation,
	useQueries,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import type { UtcWindow } from "@/lib/dates";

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

/**
 * Aulas que começam dentro da janela, com os dois limites incluídos, de todas as páginas. O
 * backend devolve na ordem de início, da mais cedo para a mais tarde.
 */
export function fetchLessons(window: UtcWindow): Promise<Lesson[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/schedule/lessons/", {
			query: {
				page,
				starts_after: window.startsAfter,
				starts_before: window.startsBefore,
			},
		}),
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

type LessonsInWindowOptions = {
	// Trocar de janela mantém as aulas da anterior até as da nova chegarem. Serve a quem não pode
	// sumir com o conteúdo durante a busca, como o formulário que lista as aulas como opções.
	keepPreviousWindow?: boolean;
	enabled?: boolean;
};

/**
 * Aulas da janela (§7.2 da arquitetura): a tela pede só o intervalo que mostra, nunca o histórico.
 */
export function useLessonsInWindow(
	window: UtcWindow,
	{ keepPreviousWindow = false, enabled = true }: LessonsInWindowOptions = {},
) {
	return useQuery({
		queryKey: queryKeys.lessonsInWindow(window),
		queryFn: () => fetchLessons(window),
		placeholderData: keepPreviousWindow ? keepPreviousData : undefined,
		enabled,
	});
}

type CachedLesson = {
	lesson: Lesson;
	updatedAt: number;
};

// As janelas devolvem a aula inteira (mesmo tipo do detalhe). Se ela está em mais de uma, vale a
// janela buscada por último, que traz a versão mais nova.
function newestCachedLesson(
	queryClient: QueryClient,
	id: string,
): CachedLesson | undefined {
	let newest: CachedLesson | undefined;
	const windows = queryClient
		.getQueryCache()
		.findAll({ queryKey: queryKeys.lessonWindows });
	for (const { queryKey, state } of windows) {
		const lesson = queryClient
			.getQueryData<Lesson[]>(queryKey)
			?.find((cachedLesson) => cachedLesson.id === id);
		const updatedAt = state.dataUpdatedAt;
		if (lesson && (!newest || updatedAt > newest.updatedAt)) {
			newest = { lesson, updatedAt };
		}
	}
	return newest;
}

function lessonQueryOptions(queryClient: QueryClient, id: string) {
	return queryOptions({
		queryKey: queryKeys.lesson(id),
		queryFn: () => fetchLesson(id),
		// Quem vem de Minhas Aulas, da Agenda ou do Início abre a aula na hora, e sem rede. A idade
		// do dado é a da janela, para ele ser atualizado no prazo normal.
		initialData: () => newestCachedLesson(queryClient, id)?.lesson,
		initialDataUpdatedAt: () => newestCachedLesson(queryClient, id)?.updatedAt,
	});
}

export function useLesson(id: string) {
	const queryClient = useQueryClient();

	return useQuery(lessonQueryOptions(queryClient, id));
}

/**
 * Uma busca por aula, pelo id, na mesma chave do detalhe: é como quem só conhece o id da aula
 * (a atividade vinculada) a encontra, qualquer que seja a data dela. Um resultado por id, na
 * mesma ordem.
 */
export function useLessonsById(ids: readonly string[]) {
	const queryClient = useQueryClient();

	return useQueries({
		queries: ids.map((id) => lessonQueryOptions(queryClient, id)),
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
		// A chave é prefixo de toda janela e de todo detalhe: tudo o que mostra a aula é buscado de
		// novo antes de a mutação terminar.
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
