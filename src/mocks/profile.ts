// Histórico de Meu Perfil (`TODO.md` 1.1, "Histórico do perfil"). Não há endpoint de histórico:
// por decisão da usuária em 16 de outubro de 2026, a lista é a dos planos de aula
// (`GET /lesson-plans/`), ordenada e filtrada aqui, e todo item é do tipo "Plano de aula". Nada
// aqui chama a rede.
import type { LessonPlan } from "@/api/lesson-plans";
import { compareInstants } from "@/lib/dates";
import {
	isRefinedLessonPlan,
	REFINED_VERSION_LABEL,
} from "@/lib/lesson-plan-refinement";

// Tipo de cada item do Histórico. Hoje todo item é um plano de aula; o tipo virá do endpoint.
export const MOCKED_HISTORY_ITEM_TYPE = "Plano de aula";

/** Tipo mostrado no item: a versão refinada tem o mesmo título do plano de origem. */
export function mockedHistoryItemType(plan: LessonPlan): string {
	return isRefinedLessonPlan(plan)
		? `${MOCKED_HISTORY_ITEM_TYPE} • ${REFINED_VERSION_LABEL}`
		: MOCKED_HISTORY_ITEM_TYPE;
}

const COMBINING_MARKS = /[\u0300-\u036f]/g;

// Sem acento e sem diferença de caixa: "historia" encontra "História".
function searchable(text: string): string {
	return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase();
}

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
	const searchedTitle = searchable(searchText.trim());
	return plans
		.filter((plan) => searchable(plan.title).includes(searchedTitle))
		.sort((plan, otherPlan) =>
			compareInstants(otherPlan.created_at, plan.created_at),
		);
}
