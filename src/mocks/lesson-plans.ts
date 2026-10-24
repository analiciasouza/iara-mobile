// TODO: mock. Este módulo reúne o que o design de Planos de Aula mostra e a API ainda não atende.
// Nada aqui chama a rede.
//
// 1. Geração do plano (`TODO.md` 5.14): criar, acompanhar o status, tentar de novo e detalhar. A
//    integração depende de `TODO.md` 1.3: `duration_minutes` e `notes` obrigatórios, resposta do
//    `POST` sem `id` e formato de `content` sem documentação. Quando ela vier, os três hooks passam
//    para `src/api/lesson-plans.ts` com a mesma forma, e as telas só trocam o import.
// 2. Lista (`TODO.md` 1.3): turmas de "Selecione a turma", quantidade de arquivos, percentual de
//    progresso, busca e filtro por disciplina.
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "@/api/client";
import {
	findCachedLessonPlan,
	type LessonPlan,
	type LessonPlanStatus,
} from "@/api/lesson-plans";
import { queryKeys } from "@/api/query-keys";
import type { components } from "@/api/types.gen";
import {
	type LessonPlanPolling,
	useLessonPlanPolling,
} from "@/hooks/use-lesson-plan-polling";

// As quatro respostas da conversa. `duration_minutes` e `notes` também são do corpo do `POST`,
// mas o design não os pergunta (`TODO.md` 1.3).
export type LessonPlanAnswers = Pick<
	components["schemas"]["LessonPlanCreate"],
	"title" | "subject" | "grade" | "topic"
>;

type SimulatedGeneration = {
	plan: LessonPlan;
	startedAt: number;
};

// Tempo de uma resposta de rede comum: sem ele a tela nunca mostraria o envio em andamento.
export const SIMULATED_RESPONSE_DELAY_MS = 600;

// Linha do tempo da geração simulada, contada do envio: `PENDING`, depois `PROCESSING` e por
// fim `COMPLETED`. Os prazos deixam o acompanhamento (uma consulta a cada 3 s) ver cada status.
export const SIMULATED_PROCESSING_AFTER_MS = 3000;
export const SIMULATED_COMPLETED_AFTER_MS = 9000;

// Valores padrão que o schema declara para os dois campos que o design não pergunta.
const SCHEMA_DEFAULT_DURATION_MINUTES = 50;
const SCHEMA_DEFAULT_NOTES = "";

const MOCKED_ID_PREFIX = "mocked-plan";

// O formato de `content` não está documentado (`TODO.md` 1.3) e a tela de detalhe não foi
// desenhada (`TODO.md` 2.6): o texto é o mesmo para todo plano, em markdown.
const MOCKED_CONTENT_MARKDOWN = `## Objetivos de aprendizagem

- Compreender os conceitos centrais do tema da aula.
- Relacionar o conteúdo com situações do cotidiano dos estudantes.

## Desenvolvimento

1. Abertura: levantamento do que a turma já sabe sobre o tema.
2. Exposição dialogada dos conceitos principais.
3. Atividade em grupos, com registro das conclusões.

## Avaliação

Participação nas discussões e entrega do registro da atividade em grupo.`;

// O plano simulado precisa de `content` no formato do schema, mas a tela mostra o markdown acima.
const MOCKED_PLAN_CONTENT: components["schemas"]["PlanContent"] = {
	objectives: [],
	steps: [],
	resources: [],
	assessment: "",
};

// As gerações simuladas vivem só na memória: ao fechar o app, elas somem.
const simulatedGenerations = new Map<string, SimulatedGeneration>();
let createdPlanCount = 0;

function simulateRequest(): Promise<void> {
	return new Promise((resolve) => {
		setTimeout(resolve, SIMULATED_RESPONSE_DELAY_MS);
	});
}

function nextMockedId(): string {
	createdPlanCount += 1;
	return `${MOCKED_ID_PREFIX}-${Date.now()}-${createdPlanCount}`;
}

function nowUtcIso(): string {
	return new Date().toISOString();
}

function simulatedStatusAfter(elapsedMs: number): LessonPlanStatus {
	if (elapsedMs >= SIMULATED_COMPLETED_AFTER_MS) {
		return "COMPLETED";
	}
	return elapsedMs >= SIMULATED_PROCESSING_AFTER_MS ? "PROCESSING" : "PENDING";
}

function planOfGeneration({
	plan,
	startedAt,
}: SimulatedGeneration): LessonPlan {
	const status = simulatedStatusAfter(Date.now() - startedAt);
	if (status !== "COMPLETED") {
		return { ...plan, status };
	}
	const completedAt = new Date(
		startedAt + SIMULATED_COMPLETED_AFTER_MS,
	).toISOString();
	return {
		...plan,
		status,
		content: MOCKED_PLAN_CONTENT,
		generated_at: completedAt,
		updated_at: completedAt,
	};
}

function startGeneration(plan: LessonPlan): LessonPlan {
	simulatedGenerations.set(plan.id, { plan, startedAt: Date.now() });
	return plan;
}

// O mesmo erro que o client devolveria para um 404 do backend.
function notFound(request: string): ApiError {
	return new ApiError({ code: "NOT_FOUND", request, status: 404 });
}

/**
 * Backend de mentira da geração. Cada função faz o papel de um endpoint e responde no formato
 * `LessonPlan` do schema; os hooks abaixo são os únicos que as chamam.
 */
export const mockedLessonPlanBackend = {
	/** Papel de `POST /lesson-plans/`: aceita o pedido e devolve o plano em `PENDING`. */
	async create(answers: LessonPlanAnswers): Promise<LessonPlan> {
		await simulateRequest();
		const createdAt = nowUtcIso();
		return startGeneration({
			...answers,
			id: nextMockedId(),
			duration_minutes: SCHEMA_DEFAULT_DURATION_MINUTES,
			notes: SCHEMA_DEFAULT_NOTES,
			status: "PENDING",
			content: null,
			error_message: "",
			model_used: "",
			prompt_version: "",
			input_tokens: null,
			output_tokens: null,
			estimated_cost: null,
			generated_at: null,
			created_at: createdAt,
			updated_at: createdAt,
		});
	},

	/**
	 * Papel de `GET /lesson-plans/{id}/`. O plano criado ou reenviado aqui segue a linha do tempo
	 * simulada. O que veio da lista real (`listedPlan`) é devolvido como a lista o entregou: o
	 * status é o do backend e não muda sozinho. Id desconhecido responde como um 404.
	 */
	async retrieve(id: string, listedPlan?: LessonPlan): Promise<LessonPlan> {
		await simulateRequest();
		const generation = simulatedGenerations.get(id);
		if (generation) {
			return planOfGeneration(generation);
		}
		if (listedPlan) {
			return listedPlan;
		}
		throw notFound("GET /lesson-plans/{id}/");
	},

	/**
	 * Papel de `POST /lesson-plans/{id}/retry/`: recomeça a geração do plano, em `PENDING`.
	 * `shownPlan` é o plano que a tela está mostrando, para o que veio da lista real.
	 */
	async retry(id: string, shownPlan?: LessonPlan): Promise<LessonPlan> {
		await simulateRequest();
		const plan = simulatedGenerations.get(id)?.plan ?? shownPlan;
		if (!plan) {
			throw notFound("POST /lesson-plans/{id}/retry/");
		}
		return startGeneration({
			...plan,
			status: "PENDING",
			content: null,
			error_message: "",
			generated_at: null,
			updated_at: nowUtcIso(),
		});
	},
};

/** Simula o envio de "Gerar Plano de Aula". O plano criado não entra na lista real. */
export function useCreateLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (answers: LessonPlanAnswers) =>
			mockedLessonPlanBackend.create(answers),
		// O detalhe abre com o plano já em cache, sem passar pelo estado de carregando.
		onSuccess: (plan) =>
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan),
	});
}

/** Detalhe do plano com o acompanhamento da geração, no formato do hook real (§7.1). */
export function useLessonPlan(id: string): LessonPlanPolling {
	const queryClient = useQueryClient();

	return useLessonPlanPolling(id, (planId) =>
		mockedLessonPlanBackend.retrieve(
			planId,
			findCachedLessonPlan(queryClient, planId),
		),
	);
}

/** Simula "Tentar novamente" de um plano que falhou. A lista real não é alterada. */
export function useRetryLessonPlan() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (id: string) =>
			mockedLessonPlanBackend.retry(
				id,
				queryClient.getQueryData<LessonPlan>(queryKeys.lessonPlan(id)),
			),
		onSuccess: (plan) =>
			queryClient.setQueryData(queryKeys.lessonPlan(plan.id), plan),
	});
}

/** Texto do plano gerado, em markdown. O plano entra só para a troca pelo campo real ser direta. */
export function mockedLessonPlanContent(_plan: LessonPlan): string {
	return MOCKED_CONTENT_MARKDOWN;
}

const MOCKED_CLASS_OPTIONS: readonly string[] = [
	"1º ano Ensino Médio",
	"2º ano Ensino Médio",
	"3º ano Ensino Médio",
];

/** Opções de "Selecione a turma". Na API `grade` é texto livre e não há lista de turmas. */
export function mockedClassOptions(): readonly string[] {
	return MOCKED_CLASS_OPTIONS;
}

const MOCKED_FILE_COUNT = 3;
const MOCKED_IN_PROGRESS_PERCENT = 40;
const COMPLETED_PERCENT = 100;

/** Quantidade de "N Arquivos" do card: o valor do design, igual para todo plano. */
export function mockedFileCount(_plan: LessonPlan): number {
	return MOCKED_FILE_COUNT;
}

/**
 * Percentual do chip de status: os valores do design ("Concluído 100%", "Em Andamento 40%").
 * `null` no plano que falhou, que o design mostra sem percentual.
 */
export function mockedProgressPercent(status: LessonPlanStatus): number | null {
	if (status === "COMPLETED") {
		return COMPLETED_PERCENT;
	}
	return status === "FAILED" ? null : MOCKED_IN_PROGRESS_PERCENT;
}

export type MockedSubjectFilter = {
	subject: string;
	planCount: number;
};

export type MockedPlanFilter = {
	// `null` é o chip "Todos".
	subject: string | null;
	searchText: string;
};

/**
 * Chips de disciplina, com a contagem de cada uma. Saem dos planos já carregados, e não do
 * total do backend: com a lista em mais de uma página, a contagem é só do que já chegou.
 */
export function mockedSubjectFilters(
	plans: readonly LessonPlan[],
): MockedSubjectFilter[] {
	const planCountBySubject = new Map<string, number>();
	for (const { subject } of plans) {
		planCountBySubject.set(subject, (planCountBySubject.get(subject) ?? 0) + 1);
	}
	return [...planCountBySubject].map(([subject, planCount]) => ({
		subject,
		planCount,
	}));
}

const COMBINING_MARKS = /[̀-ͯ]/g;

// Sem acento e sem diferença de caixa: "historia" encontra "História".
function searchable(text: string): string {
	return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
}

/** Busca por título e filtro por disciplina, feitos sobre os planos já carregados. */
export function mockedFilterLessonPlans(
	plans: readonly LessonPlan[],
	{ subject, searchText }: MockedPlanFilter,
): LessonPlan[] {
	const searchedTitle = searchable(searchText.trim());
	return plans.filter(
		(plan) =>
			(subject === null || plan.subject === subject) &&
			searchable(plan.title).includes(searchedTitle),
	);
}
