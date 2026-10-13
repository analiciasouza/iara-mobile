import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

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
