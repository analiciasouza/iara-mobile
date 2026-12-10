import {
	type MarkdownSpan,
	parseMarkdown,
	parseMarkdownInline,
} from "./markdown";

function plain(text: string): MarkdownSpan {
	return { text, bold: false, italic: false };
}

function bold(text: string): MarkdownSpan {
	return { text, bold: true, italic: false };
}

function italic(text: string): MarkdownSpan {
	return { text, bold: false, italic: true };
}

function boldItalic(text: string): MarkdownSpan {
	return { text, bold: true, italic: true };
}

describe("parseMarkdownInline", () => {
	it("keeps text without symbols as a single plain span", () => {
		expect(parseMarkdownInline("Respire fundo, sem pressa.")).toEqual([
			plain("Respire fundo, sem pressa."),
		]);
	});

	it("is empty for an empty text", () => {
		expect(parseMarkdownInline("")).toEqual([]);
	});

	it.each(["**", "__"])("reads %s as bold", (marker) => {
		expect(
			parseMarkdownInline(`Faça ${marker}três pausas${marker} por dia.`),
		).toEqual([plain("Faça "), bold("três pausas"), plain(" por dia.")]);
	});

	it.each(["*", "_"])("reads %s as italic", (marker) => {
		expect(parseMarkdownInline(`Com ${marker}calma${marker}.`)).toEqual([
			plain("Com "),
			italic("calma"),
			plain("."),
		]);
	});

	it.each(["***", "___"])("reads %s as bold and italic", (marker) => {
		expect(parseMarkdownInline(`${marker}Atenção${marker}`)).toEqual([
			boldItalic("Atenção"),
		]);
	});

	it("reads italic nested in bold, and bold nested in italic", () => {
		expect(parseMarkdownInline("**muito *bem* feito**")).toEqual([
			bold("muito "),
			boldItalic("bem"),
			bold(" feito"),
		]);
		expect(parseMarkdownInline("*muito **bem** feito*")).toEqual([
			italic("muito "),
			boldItalic("bem"),
			italic(" feito"),
		]);
	});

	it("leaves a marker without its closing pair as text", () => {
		expect(parseMarkdownInline("Nota: **sem fim")).toEqual([
			plain("Nota: **sem fim"),
		]);
		expect(parseMarkdownInline("5 * 3")).toEqual([plain("5 * 3")]);
	});

	it("does not read markers around spaces as emphasis", () => {
		expect(parseMarkdownInline("a * b * c")).toEqual([plain("a * b * c")]);
		expect(parseMarkdownInline("** não **")).toEqual([plain("** não **")]);
	});

	it("skips a loose closing marker and uses the next valid one", () => {
		expect(parseMarkdownInline("*a * b*")).toEqual([italic("a * b")]);
	});

	it("leaves the underscore inside a word as text", () => {
		expect(parseMarkdownInline("arquivo nome_do_arquivo.pdf")).toEqual([
			plain("arquivo nome_do_arquivo.pdf"),
		]);
		expect(parseMarkdownInline("não_é _isto_aqui")).toEqual([
			plain("não_é _isto_aqui"),
		]);
	});

	it.each([
		["link", "Veja [o guia](https://exemplo.br/guia)."],
		["image", "![foto](https://exemplo.br/foto.png)"],
		["inline code", "Use `respirar()` agora."],
	])("shows an unsupported %s as plain text", (_name, text) => {
		expect(parseMarkdownInline(text)).toEqual([plain(text)]);
	});
});

describe("parseMarkdown", () => {
	it("turns text without symbols into one ordinary paragraph", () => {
		expect(parseMarkdown("A respiração acalma a mente.")).toEqual([
			{ kind: "paragraph", spans: [plain("A respiração acalma a mente.")] },
		]);
	});

	it("has no blocks for an empty or blank text", () => {
		expect(parseMarkdown("")).toEqual([]);
		expect(parseMarkdown("  \n\n \t ")).toEqual([]);
	});

	it("separates paragraphs at blank lines", () => {
		expect(parseMarkdown("Primeiro.\n\n\nSegundo.")).toEqual([
			{ kind: "paragraph", spans: [plain("Primeiro.")] },
			{ kind: "paragraph", spans: [plain("Segundo.")] },
		]);
	});

	it("joins consecutive lines into the same paragraph, with a space", () => {
		expect(parseMarkdown("Inspire devagar\n  e solte o ar.  ")).toEqual([
			{ kind: "paragraph", spans: [plain("Inspire devagar e solte o ar.")] },
		]);
	});

	it.each(["\r\n", "\r"])("accepts the line break %j", (lineBreak) => {
		expect(parseMarkdown(`Um.${lineBreak}${lineBreak}Dois.`)).toHaveLength(2);
	});

	it("reads # as a title and the deeper levels as subtitles", () => {
		expect(parseMarkdown("# Respire\n## Como fazer\n###### Detalhe")).toEqual([
			{ kind: "heading", level: 1, spans: [plain("Respire")] },
			{ kind: "heading", level: 2, spans: [plain("Como fazer")] },
			{ kind: "heading", level: 2, spans: [plain("Detalhe")] },
		]);
	});

	it("drops the closing marks of a title and reads emphasis inside it", () => {
		expect(parseMarkdown("## Passo **um** ##")).toEqual([
			{ kind: "heading", level: 2, spans: [plain("Passo "), bold("um")] },
		]);
	});

	it("ends the paragraph when a title starts", () => {
		expect(parseMarkdown("Antes.\n# Título\nDepois.")).toEqual([
			{ kind: "paragraph", spans: [plain("Antes.")] },
			{ kind: "heading", level: 1, spans: [plain("Título")] },
			{ kind: "paragraph", spans: [plain("Depois.")] },
		]);
	});

	it("does not read a hashtag, seven marks or a lone mark as a title", () => {
		expect(parseMarkdown("#bemestar")).toEqual([
			{ kind: "paragraph", spans: [plain("#bemestar")] },
		]);
		expect(parseMarkdown("####### sete")).toEqual([
			{ kind: "paragraph", spans: [plain("####### sete")] },
		]);
		expect(parseMarkdown("# ")).toEqual([
			{ kind: "paragraph", spans: [plain("#")] },
		]);
	});

	it.each(["-", "*", "+"])(
		"reads lines starting with %s as a list",
		(marker) => {
			expect(
				parseMarkdown(`${marker} Inspire\n${marker} Segure\n${marker} Solte`),
			).toEqual([
				{
					kind: "list",
					ordered: false,
					items: [[plain("Inspire")], [plain("Segure")], [plain("Solte")]],
				},
			]);
		},
	);

	it.each(["1. Sente-se\n2. Feche os olhos", "1) Sente-se\n7) Feche os olhos"])(
		"reads numbered lines as an ordered list: %j",
		(source) => {
			expect(parseMarkdown(source)).toEqual([
				{
					kind: "list",
					ordered: true,
					items: [[plain("Sente-se")], [plain("Feche os olhos")]],
				},
			]);
		},
	);

	it("reads emphasis inside a list item", () => {
		expect(parseMarkdown("- **Inspire** pelo nariz")).toEqual([
			{
				kind: "list",
				ordered: false,
				items: [[bold("Inspire"), plain(" pelo nariz")]],
			},
		]);
	});

	it("starts a new list when the kind of list changes", () => {
		expect(parseMarkdown("- a\n1. b\n- c")).toEqual([
			{ kind: "list", ordered: false, items: [[plain("a")]] },
			{ kind: "list", ordered: true, items: [[plain("b")]] },
			{ kind: "list", ordered: false, items: [[plain("c")]] },
		]);
	});

	it("separates a list from the paragraphs around it", () => {
		expect(parseMarkdown("Passos:\n- um\n- dois\n\nPronto.")).toEqual([
			{ kind: "paragraph", spans: [plain("Passos:")] },
			{ kind: "list", ordered: false, items: [[plain("um")], [plain("dois")]] },
			{ kind: "paragraph", spans: [plain("Pronto.")] },
		]);
	});

	it("does not take emphasis at the start of a line for a list", () => {
		expect(parseMarkdown("*calma* sempre\n**força** também")).toEqual([
			{
				kind: "paragraph",
				spans: [
					italic("calma"),
					plain(" sempre "),
					bold("força"),
					plain(" também"),
				],
			},
		]);
	});

	it.each([
		["table", "| Dia | Minutos |\n|---|---|\n| Seg | 5 |"],
		["code block", "```\nrespirar()\n```"],
		["quote", "> Respire."],
		["rule", "---"],
	])(
		"shows an unsupported %s as plain text, without failing",
		(_name, source) => {
			const blocks = parseMarkdown(source);

			expect(blocks).toHaveLength(1);
			expect(blocks[0]).toEqual({
				kind: "paragraph",
				spans: [plain(source.split("\n").join(" "))],
			});
		},
	);
});
