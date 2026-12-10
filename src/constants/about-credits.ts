export type CreditGroup = {
	title: string;
	names: readonly string[];
};

// "Desenvolvedores" já vem com a correção de texto do PDF (p. 17).
export const CREDIT_GROUPS: readonly CreditGroup[] = [
	{
		title: "Professores e Pesquisadores envolvidos:",
		names: ["Wagner Palmeira", "Vinicius Cursino"],
	},
	{
		title: "Desenvolvedores responsáveis:",
		names: ["Ana Lícia de Souza Bispo", "Marcela do Nascimento Lima"],
	},
];
