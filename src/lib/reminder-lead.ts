import type { ReminderLeadMinutes } from "@/api/schedule";

export type ReminderLeadOption = {
	label: string;
	value: ReminderLeadMinutes;
};

// Um rótulo por valor do enum da API, nos mesmos termos que o schema descreve: o `Record` obriga
// a acompanhar o enum quando ele mudar.
const LABEL_BY_LEAD_MINUTES: Record<ReminderLeadMinutes, string> = {
	30: "30 minutos antes",
	60: "1 hora antes",
	1440: "1 dia antes",
	4320: "3 dias antes",
	10080: "7 dias antes",
};

/** Antecedência que o backend usa quando a atividade não diz qual quer. */
export const DEFAULT_REMINDER_LEAD_MINUTES: ReminderLeadMinutes = 30;

/** Se o valor é uma das antecedências que a API aceita. */
export function isReminderLeadMinutes(
	value: unknown,
): value is ReminderLeadMinutes {
	return (
		typeof value === "number" && Object.hasOwn(LABEL_BY_LEAD_MINUTES, value)
	);
}

/** Texto da antecedência, como "1 dia antes". */
export function reminderLeadLabel(leadMinutes: ReminderLeadMinutes): string {
	return LABEL_BY_LEAD_MINUTES[leadMinutes];
}

/** Antecedências como opções de uma lista de escolha, da menor para a maior. */
export const REMINDER_LEAD_OPTIONS: readonly ReminderLeadOption[] =
	// Chaves inteiras de um objeto são percorridas em ordem crescente: é isso que ordena a lista.
	Object.keys(LABEL_BY_LEAD_MINUTES)
		.map(Number)
		.filter(isReminderLeadMinutes)
		.map((value) => ({ value, label: reminderLeadLabel(value) }));
