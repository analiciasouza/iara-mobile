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

/** Cria a aula e devolve a aula inteira, com `id`. */
export function createLesson(lesson: NewLesson): Promise<Lesson> {
	return apiRequest("post", "/schedule/lessons/", { body: lesson });
}

/** Altera a aula e devolve a aula inteira, já atualizada. */
export function updateLesson({ id, changes }: LessonUpdate): Promise<Lesson> {
	return apiRequest("patch", "/schedule/lessons/{id}/", {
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

type CachedItem<Item> = {
	item: Item;
	updatedAt: number;
};

// As listas devolvem o item inteiro (mesmo tipo do detalhe). Se ele está em mais de uma lista sob
// o prefixo, vale a buscada por último, que traz a versão mais nova.
function newestCachedItem<Item extends { id: string }>(
	queryClient: QueryClient,
	listsPrefix: readonly unknown[],
	id: string,
): CachedItem<Item> | undefined {
	let newest: CachedItem<Item> | undefined;
	const lists = queryClient.getQueryCache().findAll({ queryKey: listsPrefix });
	for (const { queryKey, state } of lists) {
		const item = queryClient
			.getQueryData<Item[]>(queryKey)
			?.find((cachedItem) => cachedItem.id === id);
		const updatedAt = state.dataUpdatedAt;
		if (item && (!newest || updatedAt > newest.updatedAt)) {
			newest = { item, updatedAt };
		}
	}
	return newest;
}

function lessonQueryOptions(queryClient: QueryClient, id: string) {
	const cachedLesson = () =>
		newestCachedItem<Lesson>(queryClient, queryKeys.lessonWindows, id);

	return queryOptions({
		queryKey: queryKeys.lesson(id),
		queryFn: () => fetchLesson(id),
		// Quem vem de Minhas Aulas, da Agenda ou do Início abre a aula na hora, e sem rede. A idade
		// do dado é a da janela, para ele ser atualizado no prazo normal.
		initialData: () => cachedLesson()?.item,
		initialDataUpdatedAt: () => cachedLesson()?.updatedAt,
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

// Os números de "Atividade do dia" mudam com aula e atividade criadas, alteradas ou excluídas.
// A busca não segura a mutação: o Início só precisa estar certo quando a pessoa voltar a ele.
function invalidateDailySummaries(queryClient: QueryClient): void {
	void queryClient.invalidateQueries({ queryKey: queryKeys.dailySummaries });
}

// A resposta é a aula inteira: ela vira o detalhe em cache, sem nova busca, e as janelas, que
// podem ganhar ou perder a aula, são buscadas de novo. A mutação só termina depois dessa busca:
// quem volta para uma lista já a vê atualizada.
function storeSavedLesson(queryClient: QueryClient, lesson: Lesson) {
	queryClient.setQueryData(queryKeys.lesson(lesson.id), lesson);
	invalidateDailySummaries(queryClient);
	return queryClient.invalidateQueries({ queryKey: queryKeys.lessonWindows });
}

export function useCreateLesson() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createLesson,
		onSuccess: (lesson) => storeSavedLesson(queryClient, lesson),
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
		onSuccess: (lesson) => storeSavedLesson(queryClient, lesson),
	});
}

// Os três chips de Minhas Atividades: "Todas", "Com aula" e "Avulsas".
export type ActivityFilter = "all" | "with-lesson" | "standalone";

// `has_lesson` fora da query traz todas as atividades.
const HAS_LESSON_BY_FILTER = {
	all: undefined,
	"with-lesson": true,
	standalone: false,
} as const satisfies Record<ActivityFilter, boolean | undefined>;

/** Atividades do filtro, de todas as páginas, na ordem em que a API as devolve. */
export function fetchActivities(filter: ActivityFilter): Promise<Activity[]> {
	return fetchAllPages((page) =>
		apiRequest("get", "/schedule/activities/", {
			query: { page, has_lesson: HAS_LESSON_BY_FILTER[filter] },
		}),
	);
}

export function fetchActivity(id: string): Promise<Activity> {
	return apiRequest("get", "/schedule/activities/{id}/", {
		pathParams: { id },
	});
}

/** Cria a atividade e devolve a atividade inteira, com `id`. */
export function createActivity(activity: NewActivity): Promise<Activity> {
	return apiRequest("post", "/schedule/activities/", { body: activity });
}

/** Altera a atividade e devolve a atividade inteira, já atualizada. */
export function updateActivity({
	id,
	changes,
}: ActivityUpdate): Promise<Activity> {
	return apiRequest("patch", "/schedule/activities/{id}/", {
		pathParams: { id },
		body: changes,
	});
}

export async function deleteActivity(id: string): Promise<void> {
	await apiRequest("delete", "/schedule/activities/{id}/", {
		pathParams: { id },
	});
}

/**
 * Atividades do filtro, de todas as páginas. Trocar de filtro mantém a lista anterior na tela até
 * a nova chegar.
 */
export function useActivities(filter: ActivityFilter = "all") {
	return useQuery({
		queryKey: queryKeys.activitiesList(filter),
		queryFn: () => fetchActivities(filter),
		placeholderData: keepPreviousData,
	});
}

export function useActivity(id: string) {
	const queryClient = useQueryClient();
	const cachedActivity = () =>
		newestCachedItem<Activity>(queryClient, queryKeys.activityLists, id);

	return useQuery({
		queryKey: queryKeys.activity(id),
		queryFn: () => fetchActivity(id),
		// As listas devolvem a atividade inteira (mesmo tipo do detalhe): quem vem de uma delas abre
		// o detalhe na hora, e sem rede. A atividade que não está em lista nenhuma é buscada pelo id.
		initialData: () => cachedActivity()?.item,
		initialDataUpdatedAt: () => cachedActivity()?.updatedAt,
	});
}

// A resposta é a atividade inteira: ela vira o detalhe em cache, sem nova busca, e as listas, que
// podem ganhar, perder ou mudar a atividade, são buscadas de novo. A mutação só termina depois
// dessa busca: quem volta para a lista já a vê atualizada.
function storeSavedActivity(queryClient: QueryClient, activity: Activity) {
	queryClient.setQueryData(queryKeys.activity(activity.id), activity);
	invalidateDailySummaries(queryClient);
	return queryClient.invalidateQueries({ queryKey: queryKeys.activityLists });
}

export function useCreateActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createActivity,
		onSuccess: (activity) => storeSavedActivity(queryClient, activity),
	});
}

/**
 * Altera uma atividade. Serve a edição, concluir e desfazer a conclusão (`is_done`) e ligar e
 * desligar o lembrete (`reminder_enabled`).
 */
export function useUpdateActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: updateActivity,
		onSuccess: (activity) => storeSavedActivity(queryClient, activity),
	});
}

export function useDeleteActivity() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteActivity,
		// Tudo o que mostra atividades é buscado de novo, menos o detalhe da excluída: a tela dele
		// está saindo, e a busca só traria um "não encontrado" para ela.
		onSuccess: (_response, id) => {
			invalidateDailySummaries(queryClient);
			const deletedHash = hashKey(queryKeys.activity(id));
			return queryClient.invalidateQueries({
				queryKey: queryKeys.activitiesAll,
				predicate: (query) => query.queryHash !== deletedHash,
			});
		},
	});
}
