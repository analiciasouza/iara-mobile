import { useRouter } from "expo-router";

import { localDayKey } from "@/lib/dates";

const NEW_LESSON_ROUTE = "/lesson-plans/lessons/new";
const NEW_ACTIVITY_ROUTE = "/lesson-plans/activities/new";

type CreateShortcuts = {
	openNewLesson: () => void;
	openNewActivity: () => void;
};

/**
 * Atalhos da Agenda para "Nova aula" e "Nova atividade". Os formulários abrem na pilha de Planos
 * de Aula, onde ficam também os detalhes que tomam o lugar deles depois de salvar. A âncora põe a
 * primeira tela da aba por baixo: o voltar cai em Planos de Aula, a aba que fica selecionada, e
 * não no Início. Com `day`, o formulário abre já com a data dele.
 */
export function useCreateShortcuts(day?: Date): CreateShortcuts {
	const router = useRouter();
	const params = day ? { date: localDayKey(day) } : {};

	return {
		openNewLesson: () =>
			router.push({ pathname: NEW_LESSON_ROUTE, params }, { withAnchor: true }),
		openNewActivity: () =>
			router.push(
				{ pathname: NEW_ACTIVITY_ROUTE, params },
				{ withAnchor: true },
			),
	};
}
