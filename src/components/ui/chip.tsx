import { Pressable, Text, View } from "react-native";

export type ChipTone = "success" | "warning" | "error";

type ChipProps =
	| {
			variant: "filter";
			label: string;
			selected: boolean;
			onPress: () => void;
	  }
	| { variant: "status"; label: string; tone: ChipTone }
	| { variant: "tag"; label: string };

const PILL_CLASS = "items-center justify-center rounded-full px-three py-one";
// Texto `text` em todos os fundos, inclusive no filtro selecionado: branco sobre `accent`
// fica em 3,00:1 e reprova para texto de 12px; `text` sobre `accent` dá 5,71:1.
const LABEL_CLASS = "font-sans text-caption text-text";

const TONE_CLASS: Record<ChipTone, string> = {
	success: "bg-status-success",
	warning: "bg-status-warning",
	error: "bg-status-error",
};

const TAG_CLASS = "bg-chip-tag";
const FILTER_CLASS = "bg-chip-neutral";
const SELECTED_FILTER_CLASS = "bg-accent";

export function Chip(props: ChipProps) {
	if (props.variant === "filter") {
		const { label, selected, onPress } = props;

		return (
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={label}
				accessibilityState={{ selected }}
				onPress={onPress}
				// A pílula desenhada é mais baixa que 44pt: a área de toque fica no `Pressable`
				// em volta dela.
				className="min-h-touch min-w-touch items-center justify-center"
			>
				<View
					className={`${PILL_CLASS} ${selected ? SELECTED_FILTER_CLASS : FILTER_CLASS}`}
				>
					<Text className={LABEL_CLASS}>{label}</Text>
				</View>
			</Pressable>
		);
	}

	const backgroundClass =
		props.variant === "status" ? TONE_CLASS[props.tone] : TAG_CLASS;

	return (
		// `self-start` mantém a pílula na largura do texto, em vez de esticar com o contêiner;
		// `max-w-full` e `shrink` a limitam ao contêiner, e um rótulo longo quebra a linha.
		<View
			className={`max-w-full shrink self-start ${PILL_CLASS} ${backgroundClass}`}
		>
			<Text className={LABEL_CLASS}>{props.label}</Text>
		</View>
	);
}
