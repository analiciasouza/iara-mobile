// TODO: mock. Este módulo reúne o que o design de Meu Perfil e Configurações mostra e a API ainda
// não atende (`TODO.md` 1.1). Nada aqui chama a rede.
//
// 1. Histórico: não há endpoint de histórico, nem busca nele. Enquanto isso, a lista é a dos
//    planos de aula (`GET /lesson-plans/`), ordenada e filtrada aqui.
// 2. "Alterar Senha" e "Alterar Meus Dados": não há endpoint para trocar a senha nem os dados do
//    usuário logado. As duas ações só avisam que a função ainda não está disponível.
import type { LessonPlan } from "@/api/lesson-plans";
import { compareInstants } from "@/lib/dates";

import { mockedFilterLessonPlans } from "./lesson-plans";

// Tipo de cada item do Histórico. Hoje todo item é um plano de aula; o tipo virá do endpoint.
export const MOCKED_HISTORY_ITEM_TYPE = "Plano de aula";

export const UNAVAILABLE_FEATURE_TITLE = "Em breve";
export const UNAVAILABLE_FEATURE_MESSAGE =
	"Esta função ainda não está disponível.";

/**
 * Itens do Histórico, do criado mais recentemente para o mais antigo, com a busca por título.
 * TODO: não há endpoint de histórico (`TODO.md` 1.1, "Histórico do perfil"): a lista é a dos
 * planos de aula já carregados, e a busca é feita aqui. Quando o endpoint existir, ele devolve a
 * lista pronta, e esta função sai.
 */
export function mockedProfileHistory(
	plans: readonly LessonPlan[],
	searchText: string,
): LessonPlan[] {
	return mockedFilterLessonPlans(plans, { subject: null, searchText }).sort(
		(plan, otherPlan) => compareInstants(otherPlan.created_at, plan.created_at),
	);
}
