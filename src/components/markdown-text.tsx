import { Fragment } from "react";
import { Text, View } from "react-native";

import {
	type MarkdownBlock,
	type MarkdownHeadingLevel,
	type MarkdownSpan,
	parseMarkdown,
} from "@/lib/markdown";

type MarkdownTextProps = {
	source: string;
};

const PARAGRAPH_CLASS = "font-sans text-body text-text";

// Os dois níveis usam estilos que já existem: não há tamanho de texto próprio para o conteúdo.
const HEADING_CLASS: Record<MarkdownHeadingLevel, string> = {
	1: "font-sans-semibold text-text text-title",
	2: "font-sans-semibold text-body text-text",
};

const BULLET = "•";

// O negrito troca de família (cada peso é um arquivo de fonte). O itálico não tem arquivo
// carregado: `italic` pede a inclinação ao sistema.
function spanClassOf({ bold, italic }: MarkdownSpan): string {
	return `${bold ? "font-sans-bold" : ""} ${italic ? "italic" : ""}`.trim();
}

// O conteúdo vem pronto do texto e não muda de ordem: a posição identifica cada pedaço.
function withKeys<Item>(items: readonly Item[]) {
	return items.map((item, position) => ({ item, key: `${position}` }));
}

// O trecho sem ênfase é texto solto dentro do bloco, e não um `Text` a mais: assim o texto sem
// símbolos sai como um parágrafo comum, de um `Text` só.
function Spans({ spans }: { spans: MarkdownSpan[] }) {
	return withKeys(spans).map(({ item: span, key }) =>
		span.bold || span.italic ? (
			<Text key={key} className={spanClassOf(span)}>
				{span.text}
			</Text>
		) : (
			<Fragment key={key}>{span.text}</Fragment>
		),
	);
}

function Block({ block }: { block: MarkdownBlock }) {
	if (block.kind === "heading") {
		return (
			<Text accessibilityRole="header" className={HEADING_CLASS[block.level]}>
				<Spans spans={block.spans} />
			</Text>
		);
	}

	if (block.kind === "paragraph") {
		return (
			<Text className={PARAGRAPH_CLASS}>
				<Spans spans={block.spans} />
			</Text>
		);
	}

	return (
		<View accessibilityRole="list" className="gap-one">
			{withKeys(block.items).map(({ item, key }, position) => (
				<View key={key} className="flex-row gap-two">
					{block.ordered ? (
						<Text className={PARAGRAPH_CLASS}>{`${position + 1}.`}</Text>
					) : (
						// O marcador é só visual: lido, viraria um "marcador" solto antes de cada item.
						<Text
							accessible={false}
							importantForAccessibility="no"
							className={PARAGRAPH_CLASS}
						>
							{BULLET}
						</Text>
					)}
					<Text className={`flex-1 ${PARAGRAPH_CLASS}`}>
						<Spans spans={item} />
					</Text>
				</View>
			))}
		</View>
	);
}

/**
 * Desenha o texto de um módulo com markdown básico: parágrafos, títulos, negrito, itálico e
 * listas. O que o leitor de `src/lib/markdown.ts` não cobre aparece como texto simples.
 */
export function MarkdownText({ source }: MarkdownTextProps) {
	return (
		<View className="gap-three">
			{withKeys(parseMarkdown(source)).map(({ item: block, key }) => (
				<Block key={key} block={block} />
			))}
		</View>
	);
}
