export type PasswordRule = {
	id: string;
	/** Texto do checklist da tela "Nova senha". */
	label: string;
	isMet: (password: string) => boolean;
};

const MIN_PASSWORD_LENGTH = 8;
const UPPERCASE_LETTER = /\p{Lu}/u;
const LOWERCASE_LETTER = /\p{Ll}/u;
const DIGIT = /\d/;
// O design lista "@, #, %, &, $" como exemplos. Aqui vale qualquer caractere que não seja letra,
// número nem espaço: quem decide a regra de verdade é o backend, quando houver endpoint.
const SPECIAL_CHARACTER = /[^\p{L}\p{N}\s]/u;

// Só dá retorno rápido enquanto a pessoa digita: a política de senha é do backend.
export const PASSWORD_RULES: readonly PasswordRule[] = [
	{
		id: "min-length",
		label: `Mínimo de ${MIN_PASSWORD_LENGTH} caracteres`,
		isMet: (password) => password.length >= MIN_PASSWORD_LENGTH,
	},
	{
		id: "uppercase",
		label: "Uma letra maiúscula",
		isMet: (password) => UPPERCASE_LETTER.test(password),
	},
	{
		id: "lowercase",
		label: "Uma letra minúscula",
		isMet: (password) => LOWERCASE_LETTER.test(password),
	},
	{
		id: "digit",
		label: "Um número",
		isMet: (password) => DIGIT.test(password),
	},
	{
		id: "special-character",
		label: "Um caractere especial (@, #, %, &, $)",
		isMet: (password) => SPECIAL_CHARACTER.test(password),
	},
];

export function meetsEveryPasswordRule(password: string): boolean {
	return PASSWORD_RULES.every((rule) => rule.isMet(password));
}
