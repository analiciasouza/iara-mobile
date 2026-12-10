import { useLessonsById, useLessonsInWindow } from "@/api/schedule";
import { localToday } from "@/lib/dates";
import {
	findLesson,
	lessonOptions,
	lessonOptionsWindow,
	withChosenLesson,
} from "@/lib/lesson-options";

type ActivityLessonOptionsParams = {
	// Dia da atividade no formulário, em relógio local; `null` enquanto nenhum foi escolhido.
	activityDay: Date | null;
	// Aula marcada no formulário; `null` na atividade avulsa.
	chosenLessonId: string | null;
	// Falso enquanto a tela ainda não sabe o dia da atividade (a edição, antes de ela carregar).
	enabled?: boolean;
};

/**
 * Opções de "Vincular a uma aula" do cadastro e da edição de atividade: as aulas da janela em
 * torno do dia da atividade, que acompanha a data escolhida no formulário, mais a aula marcada
 * quando ela está fora da janela, buscada pelo id. `queries` são as buscas de que a tela depende.
 */
export function useActivityLessonOptions({
	activityDay,
	chosenLessonId,
	enabled = true,
}: ActivityLessonOptionsParams) {
	// Sem data escolhida, a janela fica em torno de hoje.
	const window = lessonOptionsWindow(activityDay ?? localToday());
	// Ao trocar a data, as opções da janela anterior ficam até as da nova chegarem: sem isso, o
	// formulário daria lugar ao carregamento e perderia o que já foi digitado.
	const windowQuery = useLessonsInWindow(window, {
		keepPreviousWindow: true,
		enabled,
	});
	const windowLessons = windowQuery.data;
	const isChosenOutsideWindow =
		chosenLessonId !== null &&
		windowLessons !== undefined &&
		findLesson(windowLessons, chosenLessonId) === null;
	const chosenLessonQueries = useLessonsById(
		isChosenOutsideWindow ? [chosenLessonId] : [],
	);
	const chosenLesson = chosenLessonQueries[0]?.data ?? null;

	return {
		queries: [windowQuery, ...chosenLessonQueries],
		options: lessonOptions(withChosenLesson(windowLessons ?? [], chosenLesson)),
	};
}
