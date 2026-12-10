import { View } from "react-native";

export type SkeletonShape = "line" | "block";

type SkeletonProps = {
	// `line` ocupa o lugar de uma linha de texto; `block`, o de um card ou item de lista.
	shape?: SkeletonShape;
};

// TODO: o design não desenhou o estado de carregando. Não há token de cor nem de altura para
// o skeleton: a cor é a de `border` e as alturas são as de espaçamento (`three` e `six`), até
// o estado ser desenhado. Sem animação pelo mesmo motivo.
const SHAPE_CLASS: Record<SkeletonShape, string> = {
	line: "h-three rounded-field",
	block: "h-six rounded-card",
};

/** Bloco que guarda o lugar do conteúdo enquanto ele carrega; usar dentro de `LoadingState`. */
export function Skeleton({ shape = "block" }: SkeletonProps) {
	return (
		<View
			// Puramente visual: quem fala com o leitor de tela é o `LoadingState` em volta.
			accessible={false}
			importantForAccessibility="no"
			className={`self-stretch bg-border ${SHAPE_CLASS[shape]}`}
		/>
	);
}
