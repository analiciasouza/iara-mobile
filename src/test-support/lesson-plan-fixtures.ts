// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Planos de aula no formato do schema e um atalho para o backend de mentira respondê-los.
import type {
	LessonPlan,
	LessonPlanGeneration,
	LessonPlanPage,
} from "@/api/lesson-plans";

import type { FakeApi } from "./fake-api";

const TIMESTAMP = "2026-10-01T12:00:00Z";
const API_HOST = "http://192.168.0.10:8000/api/v1";

// Versão única do plano concluído, já aprovada com Sim.
export const COLD_WAR_GENERATION: LessonPlanGeneration = {
	id: "ee000000-0000-4000-8000-000000000001",
	version: 1,
	status: "COMPLETED",
	refinement_instructions: "",
	feedback: "APPROVE",
	feedback_at: TIMESTAMP,
	created_at: TIMESTAMP,
};

export const COLD_WAR: LessonPlan = {
	id: "dd000000-0000-4000-8000-000000000001",
	title: "Geopolítica da Guerra Fria",
	subject: "Sociologia",
	grade: "Ensino Médio",
	topic: "Bipolaridade e corrida armamentista",
	duration_minutes: 50,
	notes: "",
	status: "COMPLETED",
	content: {
		objectives: ["Compreender a bipolaridade do pós-guerra"],
		steps: [
			{
				title: "Abertura",
				duration_minutes: 10,
				description: "Pergunta disparadora sobre o mundo dividido.",
			},
		],
		resources: ["Mapa-múndi de 1960"],
		assessment: "Debate em grupos sobre a corrida armamentista.",
	},
	error_message: "",
	model_used: "example-model",
	prompt_version: "v1",
	input_tokens: 1200,
	output_tokens: 2400,
	estimated_cost: "0.0100",
	generated_at: TIMESTAMP,
	current_generation: COLD_WAR_GENERATION,
	approved_generation: COLD_WAR_GENERATION.id,
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export const ETHICS: LessonPlan = {
	...COLD_WAR,
	id: "dd000000-0000-4000-8000-000000000002",
	title: "Ética e Cidadania na Escola",
	subject: "Filosofia",
	topic: "Ética e cidadania",
	status: "PROCESSING",
	content: null,
	generated_at: null,
	current_generation: null,
	approved_generation: null,
};

export const VARGAS_ERA: LessonPlan = {
	...COLD_WAR,
	id: "dd000000-0000-4000-8000-000000000003",
	title: "A Era Vargas: Populismo e Trabalhismo",
	subject: "História",
	topic: "Populismo",
	status: "FAILED",
	content: null,
	error_message: "Não foi possível gerar o plano. Tente novamente.",
	generated_at: null,
	current_generation: null,
	approved_generation: null,
};

export const BRAZIL_EMPIRE: LessonPlan = {
	...COLD_WAR,
	id: "dd000000-0000-4000-8000-000000000004",
	title: "O Segundo Reinado",
	subject: "História",
	topic: "Brasil Império",
	status: "PENDING",
	content: null,
	generated_at: null,
	current_generation: null,
	approved_generation: null,
};

/**
 * Plano como o backend o serve: igual a `LessonPlan`, exceto que `feedback` da versão atual pode vir
 * vazio. O backend devolve `""` enquanto a versão não tem resposta, mas o schema gerado só declara
 * as três ações, porque o campo é só de leitura e o gerador não publica a opção vazia.
 */
export type ServedLessonPlan = Omit<LessonPlan, "current_generation"> & {
	current_generation:
		| (Omit<LessonPlanGeneration, "feedback"> & {
				feedback: LessonPlanGeneration["feedback"] | "";
		  })
		| null;
};

/** O mesmo plano, concluído e aguardando o feedback da versão atual (Sim, Não ou Detalhar). */
export const COLD_WAR_AWAITING_FEEDBACK: ServedLessonPlan = {
	...COLD_WAR,
	current_generation: {
		...COLD_WAR_GENERATION,
		feedback: "",
		feedback_at: null,
	},
	approved_generation: null,
};

export function lessonPlansPagePath(page = 1): string {
	return `/lesson-plans/?page=${page}`;
}

export function lessonPlanPath(planId: string): string {
	return `/lesson-plans/${planId}/`;
}

type PageOptions = {
	// Total de planos no backend; sem ele, o da própria página.
	count?: number;
	// Número da página seguinte; sem ele, esta é a última.
	nextPage?: number;
};

export function lessonPlansPage(
	plans: LessonPlan[],
	{ count = plans.length, nextPage }: PageOptions = {},
): LessonPlanPage {
	return {
		count,
		next: nextPage ? `${API_HOST}${lessonPlansPagePath(nextPage)}` : null,
		previous: null,
		results: plans,
	};
}

/** Faz o backend de mentira responder à lista de planos, em uma página só. */
export function serveLessonPlans(
	api: FakeApi,
	plans: LessonPlan[] = [COLD_WAR, ETHICS, VARGAS_ERA],
): void {
	api.on("GET", lessonPlansPagePath(), () => ({
		status: 200,
		body: lessonPlansPage(plans),
	}));
}
