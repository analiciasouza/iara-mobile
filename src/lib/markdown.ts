// Leitor de markdown básico para o texto dos módulos de bem-estar (`body`), sem biblioteca,
// por decisão da usuária em 10 de outubro de 2026. Cobre parágrafos, títulos, negrito, itálico
// e listas. O que fica de fora (links, tabelas, imagens, código, citações) sai como texto
// simples, com os símbolos à mostra, em vez de quebrar a tela.

export type MarkdownSpan = {
	text: string;
	bold: boolean;
	italic: boolean;
};

export type MarkdownHeadingLevel = 1 | 2;

export type MarkdownBlock =
	| { kind: "heading"; level: MarkdownHeadingLevel; spans: MarkdownSpan[] }
	| { kind: "paragraph"; spans: MarkdownSpan[] }
	| { kind: "list"; ordered: boolean; items: MarkdownSpan[][] };

type Emphasis = Pick<MarkdownSpan, "bold" | "italic">;

type Delimiter = {
	marker: string;
	emphasis: Emphasis;
};

// Do mais longo para o mais curto: `***` precisa ser tentado antes de `**`, e `**` antes de `*`.
const DELIMITERS: readonly Delimiter[] = [
	{ marker: "***", emphasis: { bold: true, italic: true } },
	{ marker: "___", emphasis: { bold: true, italic: true } },
	{ marker: "**", emphasis: { bold: true, italic: false } },
	{ marker: "__", emphasis: { bold: true, italic: false } },
	{ marker: "*", emphasis: { bold: false, italic: true } },
	{ marker: "_", emphasis: { bold: false, italic: true } },
];

const PLAIN: Emphasis = { bold: false, italic: false };
const LINE_BREAK = /\r\n|\r|\n/;
// O texto é obrigatório: `#` sozinho na linha não vira um título vazio, fica como texto.
const HEADING = /^ {0,3}(#{1,6})\s+(\S.*?)(?:\s+#+)?\s*$/;
const UNORDERED_ITEM = /^\s*[-*+]\s+(.*)$/;
const ORDERED_ITEM = /^\s*\d+[.)]\s+(.*)$/;
const WORD_CHARACTER = /[\p{L}\p{N}]/u;
const WHITESPACE = /\s/;
const TITLE_MARKER_LENGTH = 1;

function isWordCharacter(character: string | undefined): boolean {
	return character !== undefined && WORD_CHARACTER.test(character);
}

// O sublinhado no meio de uma palavra (`nome_do_arquivo`) é texto, não ênfase.
function underscoreIsInsideWord(
	text: string,
	start: number,
	end: number,
): boolean {
	return isWordCharacter(text[start - 1]) || isWordCharacter(text[end]);
}

// Um `*` (ou `_`) colado em outro igual faz parte de um `**`: sozinho, não abre nem fecha itálico.
function isPartOfLongerMarker(
	text: string,
	index: number,
	marker: string,
): boolean {
	return (
		marker.length === 1 &&
		(text[index - 1] === marker || text[index + 1] === marker)
	);
}

function closingIndexOf(text: string, start: number, marker: string): number {
	const contentStart = start + marker.length;
	if (marker.length === 1 && text[contentStart] === marker) {
		return -1;
	}
	let closing = text.indexOf(marker, contentStart);

	while (closing !== -1) {
		const content = text.slice(contentStart, closing);
		const isTight =
			content.length > 0 &&
			!WHITESPACE.test(content[0]) &&
			!WHITESPACE.test(content[content.length - 1]);
		const closesInsideWord =
			marker.startsWith("_") &&
			underscoreIsInsideWord(text, start, closing + marker.length);
		if (
			isTight &&
			!closesInsideWord &&
			!isPartOfLongerMarker(text, closing, marker)
		) {
			return closing;
		}
		closing = text.indexOf(marker, closing + 1);
	}

	return -1;
}

function pushText(spans: MarkdownSpan[], text: string, emphasis: Emphasis) {
	const last = spans[spans.length - 1];
	if (last && last.bold === emphasis.bold && last.italic === emphasis.italic) {
		last.text += text;
		return;
	}
	spans.push({ text, ...emphasis });
}

function parseInlineInto(
	spans: MarkdownSpan[],
	text: string,
	inherited: Emphasis,
) {
	let position = 0;

	while (position < text.length) {
		const emphasized = DELIMITERS.map((delimiter) => ({
			delimiter,
			closing: text.startsWith(delimiter.marker, position)
				? closingIndexOf(text, position, delimiter.marker)
				: -1,
		})).find(({ closing }) => closing !== -1);

		if (!emphasized) {
			pushText(spans, text[position], inherited);
			position += 1;
			continue;
		}

		const { delimiter, closing } = emphasized;
		parseInlineInto(
			spans,
			text.slice(position + delimiter.marker.length, closing),
			{
				bold: inherited.bold || delimiter.emphasis.bold,
				italic: inherited.italic || delimiter.emphasis.italic,
			},
		);
		position = closing + delimiter.marker.length;
	}
}

/** Separa um trecho de texto em pedaços com e sem ênfase (negrito e itálico). */
export function parseMarkdownInline(text: string): MarkdownSpan[] {
	const spans: MarkdownSpan[] = [];
	parseInlineInto(spans, text, PLAIN);
	return spans;
}

/**
 * Transforma o texto em blocos prontos para desenhar. Linhas seguidas formam um parágrafo só
 * (a quebra simples vira espaço, como no markdown); linha em branco separa os blocos.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
	const blocks: MarkdownBlock[] = [];
	let paragraphLines: string[] = [];

	const closeParagraph = () => {
		if (paragraphLines.length > 0) {
			blocks.push({
				kind: "paragraph",
				spans: parseMarkdownInline(paragraphLines.join(" ")),
			});
			paragraphLines = [];
		}
	};

	const addListItem = (ordered: boolean, text: string) => {
		closeParagraph();
		const last = blocks[blocks.length - 1];
		const item = parseMarkdownInline(text.trim());
		if (last?.kind === "list" && last.ordered === ordered) {
			last.items.push(item);
			return;
		}
		blocks.push({ kind: "list", ordered, items: [item] });
	};

	for (const line of source.split(LINE_BREAK)) {
		const heading = HEADING.exec(line);
		const unorderedItem = UNORDERED_ITEM.exec(line);
		const orderedItem = ORDERED_ITEM.exec(line);

		if (line.trim() === "") {
			closeParagraph();
		} else if (heading) {
			closeParagraph();
			blocks.push({
				kind: "heading",
				// `#` é o título; de `##` em diante, subtítulo: o app só tem dois estilos para eles.
				level: heading[1].length === TITLE_MARKER_LENGTH ? 1 : 2,
				spans: parseMarkdownInline(heading[2]),
			});
		} else if (unorderedItem) {
			addListItem(false, unorderedItem[1]);
		} else if (orderedItem) {
			addListItem(true, orderedItem[1]);
		} else {
			paragraphLines.push(line.trim());
		}
	}
	closeParagraph();

	return blocks;
}
