// TODO: mock. Este módulo reúne o que o design de Minhas Atividades mostra e a API ainda não
// atende (`TODO.md` 1.5). Nada aqui chama a rede: listar, detalhar, criar, editar, concluir,
// desfazer e excluir a atividade são reais e ficam em `src/api/schedule.ts`.
//
// 1. Filtro "Com aula" / "Avulsas": `GET /schedule/activities/` não aceita o filtro.
// 2. Lembrete: não há endpoint para a professora ativar o lembrete de uma atividade.
import { useMutation } from "@tanstack/react-query";

import type { Activity } from "@/api/schedule";

// Os três chips do design: "Todas", "Com aula" e "Avulsas".
export type ActivityFilter = "all" | "with-lesson" | "standalone";

/**
 * Atividades do chip escolhido, na ordem em que chegaram: o recorte que o backend fará quando a
 * listagem aceitar o filtro.
 * TODO: a listagem não filtra (`TODO.md` 1.5, filtro "Com aula" / "Avulsas"). Por decisão da
 * usuária em 14 de outubro de 2026, o app busca todas as atividades e filtra aqui. Quando o
 * schema tiver o parâmetro, esta função sai e a tela passa a pedir o filtro à API.
 */
export function mockedActivitiesByFilter(
	activities: readonly Activity[],
	filter: ActivityFilter,
): Activity[] {
	if (filter === "with-lesson") {
		return activities.filter((activity) => activity.lesson !== null);
	}
	if (filter === "standalone") {
		return activities.filter((activity) => activity.lesson === null);
	}
	return [...activities];
}

/**
 * Ativa o lembrete da atividade, no formato da mutação que vai chamar a API.
 * TODO: não há endpoint de lembrete (`TODO.md` 1.5, "Lembrete por atividade"); hoje o backend
 * decide sozinho quando notificar. Por decisão da usuária em 14 de outubro de 2026, a ação só
 * confirma na tela ("Lembrete ativado!"), sem chamar a rede e sem guardar nada.
 */
export function useEnableActivityReminder() {
	return useMutation({
		mutationFn: async (_activityId: string): Promise<void> => {},
	});
}
