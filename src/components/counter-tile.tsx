import { Text, View } from "react-native";

export type CounterTone = "counter-1" | "counter-2" | "counter-3";

type CounterTileProps = {
	value: number;
	label: string;
	tone: CounterTone;
};

// A classe precisa estar escrita por inteiro para o NativeWind gerá-la.
const TONE_CLASS: Record<CounterTone, string> = {
	"counter-1": "text-counter-1",
	"counter-2": "text-counter-2",
	"counter-3": "text-counter-3",
};

// TODO: o número do design é maior que o estilo `title`, e não há estilo de texto para ele
// (`tokens.md`, "Tipografia"): fica em `title` até o tamanho ser definido. O cartão do design tem
// sombra, sem token: a borda `border` marca o limite.
/** Cartão de contador de "Atividade do dia": número grande na cor do contador e rótulo abaixo. */
export function CounterTile({ value, label, tone }: CounterTileProps) {
	return (
		<View
			accessible
			// Número e rótulo são lidos juntos, como um item só: "3 Planos".
			accessibilityLabel={`${value} ${label}`}
			className="flex-1 items-center gap-half rounded-card border border-border bg-background p-two"
		>
			<Text className={`font-sans-bold text-title ${TONE_CLASS[tone]}`}>
				{value}
			</Text>
			<Text className="font-sans text-caption text-text-muted">{label}</Text>
		</View>
	);
}
