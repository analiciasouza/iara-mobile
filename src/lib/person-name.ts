const WORD_SEPARATOR = /\s+/;
const MAX_INITIALS = 2;

function wordsOf(name: string): string[] {
	return name.trim().split(WORD_SEPARATOR).filter(Boolean);
}

/** Primeiro nome, como na saudação do Início ("Olá, Alessandra!"). Vazio quando não há nome. */
export function firstName(name: string): string {
	return wordsOf(name)[0] ?? "";
}

/**
 * Iniciais do primeiro e do último nome, em maiúsculas ("Alessandra Andrade Bastos" → "AB").
 * Com um nome só, uma letra; sem nome, texto vazio.
 */
export function nameInitials(name: string): string {
	const words = wordsOf(name);
	const firstAndLast =
		words.length < MAX_INITIALS ? words : [words[0], words[words.length - 1]];
	return firstAndLast
		.map((word) => word.charAt(0))
		.join("")
		.toLocaleUpperCase("pt-BR");
}
