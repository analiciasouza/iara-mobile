// TODO: mock. Os nomes de "Sobre o Aplicativo" estão como "Nome" no design (`TODO.md` 2.13). Até
// a lista ser definida, a tela mostra os nomes provisórios do design, na mesma quantidade.

export type MockedCreditGroup = {
	title: string;
	names: readonly string[];
};

const PROVISIONAL_NAME = "Nome";

// "Colaboração" não tem nome no design. "Desenvolvedores" já vem com a correção do PDF (p. 17).
export const MOCKED_CREDIT_GROUPS: readonly MockedCreditGroup[] = [
	{
		title: "Professores e Pesquisadores envolvidos:",
		names: [PROVISIONAL_NAME, PROVISIONAL_NAME, PROVISIONAL_NAME],
	},
	{
		title: "Desenvolvedores responsáveis:",
		names: [PROVISIONAL_NAME, PROVISIONAL_NAME, PROVISIONAL_NAME],
	},
	{
		title: "Designers:",
		names: [PROVISIONAL_NAME, PROVISIONAL_NAME],
	},
	{
		title: "Colaboração:",
		names: [],
	},
];
