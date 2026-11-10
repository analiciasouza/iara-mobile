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

import { apiRequest } from "./client";
import { fetchAllPages } from "./pagination";
import { queryKeys } from "./query-keys";
import type { components, operations } from "./types.gen";

export type LessonPlan = components["schemas"]["LessonPlan"];
export type LessonPlanStatus = components["schemas"]["StatusEnum"];
export type LessonPlanPage = components["schemas"]["PaginatedLessonPlanList"];
export type PlanContent = components["schemas"]["PlanContent"];
export type PlanStep = components["schemas"]["PlanStep"];
export type LessonPlanGeneration =
	components["schemas"]["LessonPlanGenerationSummary"];
export type LessonPlanFeedbackAction = components["schemas"]["ActionEnum"];

// O que o professor responde sobre a versão na tela: Sim (`APPROVE`) e Não (`REJECT`) não levam
// texto; Detalhar (`REFINE`) leva o ajuste pedido.
export type LessonPlanFeedbackChoice =
	| { action: Exclude<LessonPlanFeedbackAction, "REFINE"> }
	| { action: "REFINE"; instructions: string };

export type LessonPlanFeedbackRequest = LessonPlanFeedbackChoice & {
	planId: string;
	// `id` de `current_generation` na tela: com ele, o backend recusa a resposta sobre uma versão
	// que já mudou (outra aba, outro aparelho) em vez de aplicá-la à versão nova.
	generationId: string;
};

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
 * Resposta do professor sobre a versão atual. Sim responde `200`, já aprovado; Não e Detalhar
 * respondem `202` com o plano de volta em `PENDING`, gerando a versão nova.
 */
export function sendLessonPlanFeedback(
	request: LessonPlanFeedbackRequest,
): Promise<LessonPlan> {
	const { planId, generationId } = request;
	// `instructions` só vai no `REFINE`: nas outras ações o backend o descarta.
	const body =
		request.action === "REFINE"
			? {
					action: request.action,
					instructions: request.instructions,
					generation: generationId,
				}
			: { action: request.action, generation: generationId };

	return apiRequest("post", "/lesson-plans/{id}/feedback/", {
		pathParams: { id: planId },
		body,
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

/**
 * Sim, Não e Detalhar do plano concluído. O plano devolvido vai para o cache do detalhe: aprovado,
 * a tela esconde os botões; em `PENDING`, ela volta ao acompanhamento da geração, e o polling de
 * `useLessonPlan` recomeça. O envio nunca é repetido sozinho (Não e Detalhar gastam a cota diária).
 */
export function useLessonPlanFeedback() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: sendLessonPlanFeedback,
		onSuccess: (plan) => {
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan);
			invalidateLessonPlanLists(queryClient);
		},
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
