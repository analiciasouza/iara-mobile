// TODO: mock. Os contadores de "Atividade do dia" do Início não vêm da API (`TODO.md` 1.2 e
// 2.1): o ideal é um endpoint de resumo do dia, e o que cada contador conta ainda não foi
// definido no design. Até lá, o app conta sobre as listas que já busca, sem endpoint novo. Nada
// aqui chama a rede.
import type { LessonPlan } from "@/api/lesson-plans";
import type { Activity, Lesson } from "@/api/schedule";
import { isSameLocalDay, toLocal } from "@/lib/dates";

import { mockedScheduledLessonCount } from "./lessons";

export type DailyActivityCounts = {
	plans: number;
	lessons: number;
	activities: number;
};

type DailyActivitySources = {
	plans: readonly Pick<LessonPlan, "created_at">[];
	// Aulas que já são as de hoje: a janela do dia vai para a API em `useLessonsInWindow`.
	todayLessons: readonly Pick<Lesson, "is_canceled">[];
	activities: readonly Pick<Activity, "starts_at">[];
};

function isOnLocalDay(utcIso: string, localDay: Date): boolean {
	return isSameLocalDay(toLocal(utcIso), localDay);
}

/**
 * Os três números de "Atividade do dia", contados no app: planos criados hoje, aulas de hoje
 * sem as canceladas e atividades marcadas para hoje.
 */
export function mockedDailyActivityCounts(
	{ plans, todayLessons, activities }: DailyActivitySources,
	today: Date,
): DailyActivityCounts {
	return {
		plans: plans.filter((plan) => isOnLocalDay(plan.created_at, today)).length,
		lessons: mockedScheduledLessonCount(todayLessons),
		activities: activities.filter((activity) =>
			isOnLocalDay(activity.starts_at, today),
		).length,
	};
}
