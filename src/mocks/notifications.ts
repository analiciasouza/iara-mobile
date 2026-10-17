// TODO: mock. A API não tem lista de notificações para o sino do Início (`TODO.md` 1.2). Até o
// backend entregar o endpoint, o sino mostra os exemplos abaixo, fixos e sem chamar a rede.
// Quando ele existir, `useNotifications` passa para `src/api/` como `useQuery`, com a mesma forma
// de dado, e a tela só troca o import.

export type MockedNotification = {
	id: string;
	title: string;
	message: string;
};

const EXAMPLE_NOTIFICATIONS: readonly MockedNotification[] = [
	{
		id: "mocked-notification-1",
		title: "Plano de aula pronto",
		message: "Seu plano de aula foi gerado e já pode ser consultado.",
	},
	{
		id: "mocked-notification-2",
		title: "Aula em breve",
		message: "Sua próxima aula começa em 30 minutos.",
	},
	{
		id: "mocked-notification-3",
		title: "Atividade para hoje",
		message: "Há uma atividade marcada para hoje que ainda não foi concluída.",
	},
];

/** Notificações do sino, no formato do dado que a API vai entregar. */
export function useNotifications(): { data: readonly MockedNotification[] } {
	return { data: EXAMPLE_NOTIFICATIONS };
}
