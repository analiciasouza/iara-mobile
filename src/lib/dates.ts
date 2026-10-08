import { endOfDay, format, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatInTimeZone, fromZonedTime, toZonedTime } from "date-fns-tz";

const SHORT_TIME_PATTERN = "HH:mm";
const SHORT_DATE_PATTERN = "dd/MM/yyyy";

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
