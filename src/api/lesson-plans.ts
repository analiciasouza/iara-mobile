import {
	keepPreviousData,
	type QueryClient,
	useInfiniteQuery,
	useMutation,
	useQuery,
	useQueryClient,
} from "@tanstack/react-query";

import {
	type LessonPlanPolling,
	useLessonPlanPolling,
} from "@/hooks/use-lesson-plan-polling";

import { ApiError, apiRequest } from "./client";
import { fetchAllPages } from "./pagination";
import { queryKeys } from "./query-keys";
import type { components, operations } from "./types.gen";

export type LessonPlan = components["schemas"]["LessonPlan"];
export type LessonPlanStatus = components["schemas"]["StatusEnum"];
export type LessonPlanPage = components["schemas"]["PaginatedLessonPlanList"];
export type PlanContent = components["schemas"]["PlanContent"];
export type PlanStep = components["schemas"]["PlanStep"];
export type LessonPlanFeedback = components["schemas"]["LessonPlanFeedback"];
export type LessonPlanRating = components["schemas"]["RatingEnum"];
export type LessonPlanFeedbackAnswers =
	components["schemas"]["LessonPlanFeedbackInput"];

// As quatro respostas da conversa. `duration_minutes` e `notes` também são aceitos no `POST`, mas
// são opcionais, o design não os pergunta e o backend aplica o padrão (50 e "").
export type LessonPlanAnswers = Pick<
	components["schemas"]["LessonPlanCreate"],
	"title" | "subject" | "grade" | "topic"
>;

// Busca por parte do título e disciplina inteira, as duas sem diferenciar maiúsculas, feitas pelo
// backend. Texto vazio vale como filtro ausente.
export type LessonPlanListFilters = Pick<
	NonNullable<operations["lesson_plans_list"]["parameters"]["query"]>,
	"search" | "subject"
>;

const FIRST_PAGE = 1;

// Sem os filtros vazios: `?search=` vazio pediria ao backend uma busca que não filtra nada, e a
// chave de cache seria diferente da lista sem filtro.
function activeFilters({
	search,
	subject,
}: LessonPlanListFilters): LessonPlanListFilters {
	const trimmedSearch = search?.trim();
	return {
		search: trimmedSearch ? trimmedSearch : undefined,
		subject: subject ? subject : undefined,
	};
}

export function fetchLessonPlansPage(
	page: number,
	filters: LessonPlanListFilters = {},
): Promise<LessonPlanPage> {
	return apiRequest("get", "/lesson-plans/", {
		query: { page, ...activeFilters(filters) },
	});
}

export function fetchAllLessonPlans(): Promise<LessonPlan[]> {
	return fetchAllPages((page) => fetchLessonPlansPage(page));
}

export function fetchLessonPlan(id: string): Promise<LessonPlan> {
	return apiRequest("get", "/lesson-plans/{id}/", { pathParams: { id } });
}

/** Pede a geração: o backend aceita (`202`) e devolve o plano em `PENDING`, sem esperar o modelo. */
export function createLessonPlan({
	title,
	subject,
	grade,
	topic,
}: LessonPlanAnswers): Promise<LessonPlan> {
	// Só os quatro campos da conversa, mesmo que quem chama traga mais.
	return apiRequest("post", "/lesson-plans/", {
		body: { title, subject, grade, topic },
	});
}

export function retryLessonPlan(id: string): Promise<LessonPlan> {
	return apiRequest("post", "/lesson-plans/{id}/retry/", {
		pathParams: { id },
	});
}

/**
 * Grava a avaliação do plano, substituindo a anterior. A resposta traz só a avaliação, não o plano.
 * Comentário vazio sai do corpo: o contrato define que, sem `comment`, o anterior é apagado.
 */
export function saveLessonPlanFeedback({
	id,
	rating,
	comment,
}: LessonPlanFeedbackAnswers & { id: string }): Promise<LessonPlanFeedback> {
	return apiRequest("put", "/lesson-plans/{id}/feedback/", {
		pathParams: { id },
		body: comment ? { rating, comment } : { rating },
	});
}

/** Pede uma nova versão do plano: como na criação, o `202` traz o plano novo, em `PENDING`. */
export function refineLessonPlan({
	id,
	instructions,
}: {
	id: string;
	instructions: string;
}): Promise<LessonPlan> {
	return apiRequest("post", "/lesson-plans/{id}/refine/", {
		pathParams: { id },
		body: { instructions },
	});
}

export async function deleteLessonPlan(id: string): Promise<void> {
	await apiRequest("delete", "/lesson-plans/{id}/", { pathParams: { id } });
}

/**
 * Lista de planos, uma página por vez: a seguinte só é pedida quando a tela chama
 * `fetchNextPage`. O tamanho da página é o padrão do backend. Com busca ou disciplina, quem
 * filtra é o backend; ao trocar o filtro, a lista anterior continua na tela até a nova chegar.
 */
export function useLessonPlans(filters: LessonPlanListFilters = {}) {
	const appliedFilters = activeFilters(filters);

	return useInfiniteQuery({
		queryKey: queryKeys.lessonPlansListWith(appliedFilters),
		queryFn: ({ pageParam }) => fetchLessonPlansPage(pageParam, appliedFilters),
		initialPageParam: FIRST_PAGE,
		placeholderData: keepPreviousData,
		// Página vazia encerra a lista mesmo com `next` preenchido: sem isso, uma resposta fora do
		// contrato prenderia a tela pedindo páginas sem fim.
		getNextPageParam: (lastPage, _pages, lastPageNumber) =>
			lastPage.next && lastPage.results.length > 0
				? lastPageNumber + 1
				: undefined,
	});
}

/**
 * Todos os planos, de todas as páginas. É a lista de quem vincula um plano a uma aula: a lista
 * suspensa precisa de todas as opções, e o título do plano vinculado sai dela, sem uma busca de
 * detalhe por aula.
 */
export function useAllLessonPlans() {
	return useQuery({
		queryKey: queryKeys.lessonPlansAll,
		queryFn: fetchAllLessonPlans,
	});
}

// As listas (com e sem filtro, e a completa) mostram o status de cada plano: um plano criado ou
// reenviado precisa aparecer nelas. O detalhe fica de fora, porque a mutação já o grava.
function invalidateLessonPlanLists(queryClient: QueryClient): void {
	void queryClient.invalidateQueries({ queryKey: queryKeys.lessonPlansList });
	void queryClient.invalidateQueries({ queryKey: queryKeys.lessonPlansAll });
}

// O contador "Planos" de "Atividade do dia" conta os planos criados hoje: criar e excluir o mudam.
function invalidateDailySummaries(queryClient: QueryClient): void {
	void queryClient.invalidateQueries({ queryKey: queryKeys.dailySummaries });
}

// `VALIDATION` em `status` quer dizer que o plano não está mais em "Concluído" no backend: o cache
// que mostrou o formulário está velho, e o plano é buscado de novo.
function reloadPlanRefusedByStatus(
	queryClient: QueryClient,
	error: Error,
	id: string,
): void {
	if (
		error instanceof ApiError &&
		error.code === "VALIDATION" &&
		"status" in error.details
	) {
		void queryClient.invalidateQueries({
			queryKey: queryKeys.lessonPlan(id),
			exact: true,
		});
	}
}

/** Envio de "Gerar Plano de Aula". O `POST` nunca é repetido sozinho (limite diário). */
export function useCreateLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: createLessonPlan,
		// O detalhe abre com o plano já em cache, sem passar pelo estado de carregando. As listas
		// são atualizadas sem segurar o envio: a tela segue para o acompanhamento assim que o
		// `202` chega.
		onSuccess: (plan) => {
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan);
			invalidateLessonPlanLists(queryClient);
			invalidateDailySummaries(queryClient);
		},
	});
}

/** Detalhe do plano, com o acompanhamento da geração por `GET /lesson-plans/{id}/` (§7.1). */
export function useLessonPlan(id: string): LessonPlanPolling {
	return useLessonPlanPolling(id, fetchLessonPlan);
}

/** "Tentar novamente" de um plano que falhou: a geração recomeça em `PENDING`. */
export function useRetryLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: retryLessonPlan,
		onSuccess: (plan) => {
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan);
			invalidateLessonPlanLists(queryClient);
		},
	});
}

/** Envio da avaliação do plano concluído ("Bom" ou "Ruim", com o comentário opcional). */
export function useSaveLessonPlanFeedback() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: saveLessonPlanFeedback,
		onSuccess: async (feedback, { id }) => {
			const planKey = queryKeys.lessonPlan(id);
			// Uma busca do detalhe ainda a caminho partiu de antes da gravação: se chegasse depois,
			// traria a avaliação antiga de volta.
			await queryClient.cancelQueries({ queryKey: planKey, exact: true });
			queryClient.setQueryData<LessonPlan>(planKey, (plan) =>
				plan ? { ...plan, feedback } : plan,
			);
			invalidateLessonPlanLists(queryClient);
		},
		onError: (error, { id }) =>
			reloadPlanRefusedByStatus(queryClient, error, id),
	});
}

/** Pedido de refinamento. Como a criação, conta no limite diário e nunca é repetido sozinho. */
export function useRefineLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: refineLessonPlan,
		onSuccess: (plan) => {
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan);
			invalidateLessonPlanLists(queryClient);
			invalidateDailySummaries(queryClient);
		},
		onError: (error, { id }) =>
			reloadPlanRefusedByStatus(queryClient, error, id),
	});
}

export function useDeleteLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: deleteLessonPlan,
		// A chave da lista é prefixo das páginas e dos detalhes: tudo o que mostra o plano
		// excluído é buscado de novo.
		onSuccess: () => {
			invalidateDailySummaries(queryClient);
			return queryClient.invalidateQueries({ queryKey: queryKeys.lessonPlans });
		},
	});
}
