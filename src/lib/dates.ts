import {
	addDays,
	addWeeks,
	differenceInCalendarDays,
	endOfDay,
	format,
	isSameDay,
	isValid,
	parse,
	set,
	startOfDay,
	startOfWeek,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

const SHORT_TIME_PATTERN = "HH:mm";
const SHORT_DATE_PATTERN = "dd/MM/yyyy";
const LONG_DATE_PATTERN = "d 'de' MMMM 'de' yyyy";
const DAY_AND_MONTH_PATTERN = "d 'de' MMMM";
const WEEKDAY_PATTERN = "EEEE";
const WEEKDAY_ABBREVIATION_PATTERN = "EEEEEE";
const DAY_OF_MONTH_PATTERN = "d";
const MONTH_AND_YEAR_PATTERN = "MMMM yyyy";
const DAY_KEY_PATTERN = "yyyy-MM-dd";
// O `parse` do date-fns aceita ano e mês com menos dígitos: o formato é conferido antes.
const DAY_KEY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;
// "segunda-feira" a "sexta-feira"; sábado e domingo não têm o sufixo.
const WEEKDAY_SUFFIX = /-feira$/;

// A semana da agenda vai de segunda a domingo, como no design (decisão de 15 de outubro de 2026).
const MONDAY = 1;
const DAYS_IN_A_WEEK = 7;

const TODAY_LABEL = "Hoje";
const TOMORROW_LABEL = "Amanhã";
const DAYS_UNTIL_TOMORROW = 1;

export type UtcWindow = {
	startsAfter: string;
	startsBefore: string;
};

// O fuso é o do aparelho, não um fixo (America/Maceio): quem está fora de Alagoas vê o horário de onde está.
// É lido a cada chamada porque o usuário pode trocar o fuso do sistema com o app aberto.
function deviceTimeZone(): string {
	return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/**
 * Converte um instante UTC da API em uma data cujos campos (dia, hora, minuto) são os do relógio local.
 * Use o resultado só para exibir ou para montar outra data local; para enviar à API, passe por `toUtcIso`.
 */
export function toLocal(
	utcIso: string,
	timeZone: string = deviceTimeZone(),
): Date {
	return toZonedTime(utcIso, timeZone);
}

export function shortTime(
	utcIso: string,
	timeZone: string = deviceTimeZone(),
): string {
	return formatInTimeZone(utcIso, timeZone, SHORT_TIME_PATTERN, {
		locale: ptBR,
	});
}

/**
 * Data no padrão dos campos de formulário (`24/09/2026`), lida dos campos de relógio local de `localDate`.
 * Serve para a data que sai de um seletor ou de `toLocal`; um instante UTC da API passa antes por `toLocal`.
 */
export function localShortDate(localDate: Date): string {
	return format(localDate, SHORT_DATE_PATTERN, { locale: ptBR });
}

/** Horário (`10:00`) lido dos campos de relógio local de `localDate`; para um instante UTC da API, use `shortTime`. */
export function localShortTime(localDate: Date): string {
	return format(localDate, SHORT_TIME_PATTERN, { locale: ptBR });
}

/** Lê os campos da data como horário de relógio local e devolve o instante em ISO 8601 UTC. */
export function toUtcIso(
	localDate: Date,
	timeZone: string = deviceTimeZone(),
): string {
	return fromZonedTime(localDate, timeZone).toISOString();
}

/**
 * Janela de `GET /schedule/lessons/`: do primeiro instante de `firstLocalDay` ao último de `lastLocalDay`.
 * O fim é o último milissegundo do dia, e não a meia-noite seguinte, para a aula da 0h do dia seguinte
 * ficar de fora mesmo que o backend trate `starts_before` como limite inclusivo.
 */
export function toUtcWindow(
	firstLocalDay: Date,
	lastLocalDay: Date,
	timeZone: string = deviceTimeZone(),
): UtcWindow {
	return {
		startsAfter: toUtcIso(startOfDay(firstLocalDay), timeZone),
		startsBefore: toUtcIso(endOfDay(lastLocalDay), timeZone),
	};
}

/** O dia de hoje no relógio local, à 0h: o ponto de partida do seletor de data. */
export function localToday(timeZone: string = deviceTimeZone()): Date {
	return startOfDay(toZonedTime(new Date(), timeZone));
}

/** Diz se as duas datas caem no mesmo dia do relógio local, qualquer que seja a hora. */
export function isSameLocalDay(localDate: Date, otherLocalDate: Date): boolean {
	return isSameDay(localDate, otherLocalDate);
}

/** Data por extenso (`14 de setembro de 2026`), lida dos campos de relógio local de `localDate`. */
export function localLongDate(localDate: Date): string {
	return format(localDate, LONG_DATE_PATTERN, { locale: ptBR });
}

/** Dia e mês por extenso (`14 de setembro`), lidos dos campos de relógio local de `localDate`. */
export function localDayAndMonth(localDate: Date): string {
	return format(localDate, DAY_AND_MONTH_PATTERN, { locale: ptBR });
}

function capitalized(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Dia da semana, dia e mês (`Segunda-feira, 14 de setembro`), lidos dos campos de relógio local de `localDate`. */
export function localWeekdayDayAndMonth(localDate: Date): string {
	const weekday = format(localDate, WEEKDAY_PATTERN, { locale: ptBR });
	return `${capitalized(weekday)}, ${localDayAndMonth(localDate)}`;
}

/**
 * Dia da semana sem o "-feira", dia e mês (`Quarta, 18 de novembro`), lidos dos campos de relógio
 * local de `localDate`: o título da tela do dia, mais curto que o de `localWeekdayDayAndMonth`.
 */
export function localShortWeekdayDayAndMonth(localDate: Date): string {
	const weekday = format(localDate, WEEKDAY_PATTERN, { locale: ptBR }).replace(
		WEEKDAY_SUFFIX,
		"",
	);
	return `${capitalized(weekday)}, ${localDayAndMonth(localDate)}`;
}

/**
 * Dia do relógio local em `AAAA-MM-DD` (`2026-11-18`), como vai no endereço da tela do dia. Não é
 * um instante: o mesmo texto vale para o dia inteiro, no fuso do aparelho.
 */
export function localDayKey(localDate: Date): string {
	return format(localDate, DAY_KEY_PATTERN);
}

/**
 * O dia, à 0h do relógio local, de um texto `AAAA-MM-DD` de `localDayKey`. Devolve `null` para
 * texto ausente, fora do formato ou de data que não existe (`2026-02-30`), como pode chegar num link.
 */
export function parseLocalDayKey(dayKey: string | undefined): Date | null {
	if (!dayKey || !DAY_KEY_FORMAT.test(dayKey)) {
		return null;
	}
	const localDay = parse(dayKey, DAY_KEY_PATTERN, new Date());
	return isValid(localDay) ? startOfDay(localDay) : null;
}

/** Abreviação do dia da semana em maiúsculas (`SEG`), como na faixa de dias da agenda. */
export function localWeekdayAbbreviation(localDate: Date): string {
	return format(localDate, WEEKDAY_ABBREVIATION_PATTERN, {
		locale: ptBR,
	}).toUpperCase();
}

/** Dia do mês sem zero à esquerda (`14`). */
export function localDayOfMonth(localDate: Date): string {
	return format(localDate, DAY_OF_MONTH_PATTERN, { locale: ptBR });
}

/** Mês e ano (`Setembro 2026`), lidos dos campos de relógio local de `localDate`. */
export function localMonthAndYear(localDate: Date): string {
	return capitalized(
		format(localDate, MONTH_AND_YEAR_PATTERN, { locale: ptBR }),
	);
}

/** A segunda-feira, à 0h, da semana de `localDate`. */
export function localWeekStart(localDate: Date): Date {
	return startOfWeek(startOfDay(localDate), { weekStartsOn: MONDAY });
}

/** O domingo, à 0h, da semana de `localDate`. */
export function localWeekEnd(localDate: Date): Date {
	return addDays(localWeekStart(localDate), DAYS_IN_A_WEEK - 1);
}

/** Os sete dias, de segunda a domingo e à 0h, da semana de `localDate`. */
export function localWeekDays(localDate: Date): Date[] {
	const monday = localWeekStart(localDate);
	return Array.from({ length: DAYS_IN_A_WEEK }, (_, dayIndex) =>
		addDays(monday, dayIndex),
	);
}

/** Soma (ou, com número negativo, subtrai) dias do calendário local, mantendo a hora do relógio. */
export function addLocalDays(localDate: Date, days: number): Date {
	return addDays(localDate, days);
}

/** Soma (ou, com número negativo, subtrai) semanas do calendário local, mantendo a hora do relógio. */
export function addLocalWeeks(localDate: Date, weeks: number): Date {
	return addWeeks(localDate, weeks);
}

/**
 * Dia de um instante UTC da API em relação a hoje, no fuso local: `Hoje, 20 de março`,
 * `Amanhã, 21 de março` e, nos demais dias, o dia da semana (`Segunda-feira, 14 de setembro`).
 */
export function relativeDayLabel(
	utcIso: string,
	timeZone: string = deviceTimeZone(),
): string {
	const localDay = toLocal(utcIso, timeZone);
	const daysFromToday = differenceInCalendarDays(
		localDay,
		localToday(timeZone),
	);
	const dayAndMonth = localDayAndMonth(localDay);

	if (daysFromToday === 0) {
		return `${TODAY_LABEL}, ${dayAndMonth}`;
	}
	if (daysFromToday === DAYS_UNTIL_TOMORROW) {
		return `${TOMORROW_LABEL}, ${dayAndMonth}`;
	}
	return localWeekdayDayAndMonth(localDay);
}

/**
 * Dia e horário de um instante UTC da API, no fuso local, como no item de atividade: `Hoje, 10:00`,
 * `Amanhã, 09:00` e, nos demais dias, a data curta (`24/09/2026, 10:00`).
 */
export function relativeShortDateTime(
	utcIso: string,
	timeZone: string = deviceTimeZone(),
): string {
	const localDay = toLocal(utcIso, timeZone);
	const daysFromToday = differenceInCalendarDays(
		localDay,
		localToday(timeZone),
	);
	const time = shortTime(utcIso, timeZone);

	if (daysFromToday === 0) {
		return `${TODAY_LABEL}, ${time}`;
	}
	if (daysFromToday === DAYS_UNTIL_TOMORROW) {
		return `${TOMORROW_LABEL}, ${time}`;
	}
	return `${localShortDate(localDay)}, ${time}`;
}

/** Horário de início e de término (`07:30 - 09:10`) de dois instantes UTC da API, no fuso local. */
export function shortTimeRange(
	startUtcIso: string,
	endUtcIso: string,
	timeZone: string = deviceTimeZone(),
): string {
	return `${shortTime(startUtcIso, timeZone)} - ${shortTime(endUtcIso, timeZone)}`;
}

/**
 * Junta o dia de `localDay` com a hora e o minuto de `localTime`, como saem dos campos de data e
 * de hora de um formulário. O resultado segue em relógio local: para enviar à API, passe por `toUtcIso`.
 */
export function withLocalTime(localDay: Date, localTime: Date): Date {
	return set(localDay, {
		hours: localTime.getHours(),
		minutes: localTime.getMinutes(),
		seconds: 0,
		milliseconds: 0,
	});
}

function instantOf(utcIso: string): number {
	const instant = Date.parse(utcIso);
	if (Number.isNaN(instant)) {
		throw new RangeError(`Invalid date: ${utcIso}`);
	}
	return instant;
}

/**
 * Ordem de dois instantes UTC da API, para `sort`: negativo quando o primeiro vem antes. Compara
 * o instante, e não o texto, porque a API pode devolver a mesma hora com outro deslocamento.
 */
export function compareInstants(utcIso: string, otherUtcIso: string): number {
	return instantOf(utcIso) - instantOf(otherUtcIso);
}

/** Diz se o instante UTC cai dentro da janela, com os dois limites incluídos. */
export function isWithinUtcWindow(utcIso: string, window: UtcWindow): boolean {
	const instant = instantOf(utcIso);
	return (
		instant >= instantOf(window.startsAfter) &&
		instant <= instantOf(window.startsBefore)
	);
}
