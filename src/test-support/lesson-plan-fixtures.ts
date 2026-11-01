// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Planos de aula no formato do schema e um atalho para o backend de mentira respondê-los.
import type {
	LessonPlan,
	LessonPlanFeedback,
	LessonPlanPage,
} from "@/api/lesson-plans";

import type { FakeApi } from "./fake-api";

const TIMESTAMP = "2026-10-01T12:00:00Z";
const API_HOST = "http://192.168.0.10:8000/api/v1";

export const COLD_WAR: LessonPlan = {
	id: "dd000000-0000-4000-8000-000000000001",
	title: "Geopolítica da Guerra Fria",
	subject: "Sociologia",
	grade: "Ensino Médio",
	topic: "Bipolaridade e corrida armamentista",
	duration_minutes: 50,
	notes: "",
	refined_from: null,
	refinement_instructions: "",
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
	feedback: null,
	generated_at: TIMESTAMP,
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
};

// Versão refinada de `COLD_WAR`: mesmo título, com o pedido preenchido.
export const COLD_WAR_REFINED: LessonPlan = {
	...COLD_WAR,
	id: "dd000000-0000-4000-8000-000000000005",
	refined_from: COLD_WAR.id,
	refinement_instructions: "Inclua uma atividade em grupo.",
};

// Versão cuja origem foi apagada antes da geração: o backend a marca como falha sem conserto.
export const ORPHAN_REFINEMENT: LessonPlan = {
	...COLD_WAR_REFINED,
	id: "dd000000-0000-4000-8000-000000000006",
	refined_from: null,
	status: "FAILED",
	content: null,
	error_message: "O plano original foi excluído antes da geração.",
	generated_at: null,
};

export const POSITIVE_FEEDBACK: LessonPlanFeedback = {
	rating: "POSITIVE",
	comment: "Os alunos gostaram.",
	created_at: TIMESTAMP,
	updated_at: TIMESTAMP,
};

export function lessonPlansPagePath(page = 1): string {
	return `/lesson-plans/?page=${page}`;
}

export function lessonPlanPath(planId: string): string {
	return `/lesson-plans/${planId}/`;
}

export function lessonPlanFeedbackPath(planId: string): string {
	return `${lessonPlanPath(planId)}feedback/`;
}

export function lessonPlanRefinePath(planId: string): string {
	return `${lessonPlanPath(planId)}refine/`;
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
