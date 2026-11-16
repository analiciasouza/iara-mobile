import { Pressable, Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { relativeDayLabel, shortTimeRange } from "@/lib/dates";

type LessonCardProps = {
	subject: string;
	// Turma e sala ("3º Médio B • Sala 14", de `classGroupAndRoom`); vazio não é desenhado.
	classGroupAndRoom: string;
	// Tema da aula, o chip do card: a tela o calcula com `lessonTopic`. `null` é o card sem chip.
	topic: string | null;
	// Instantes UTC da API: o card os mostra no fuso local, por `src/lib/dates.ts`.
	startsAt: string;
	endsAt: string;
	isCanceled: boolean;
	onPress: () => void;
};

const CANCELED_LABEL = "Cancelada";

// TODO: no design o chip de tema é `primary` com texto branco e um ponto amarelo, e o card tem
// sombra; o `Chip` não tem essa variante. Fica a etiqueta `tag` até a usuária decidir. A marca
// "Cancelada" não foi desenhada: usa o chip de status `error`, com texto.
/** Card de "Minhas Aulas": disciplina, turma, tema, dia e horário; abre os dados da aula. */
export function LessonCard({
	subject,
	classGroupAndRoom,
	topic,
	startsAt,
	endsAt,
	isCanceled,
	onPress,
}: LessonCardProps) {
	const dayLabel = relativeDayLabel(startsAt);
	const timeRange = shortTimeRange(startsAt, endsAt);
	const announcedParts = [
		subject,
		classGroupAndRoom,
		topic,
		isCanceled ? CANCELED_LABEL : null,
		dayLabel,
		timeRange,
	].filter(Boolean);

	return (
		<Pressable
			accessibilityRole="link"
			// O card inteiro é um controle só: o nome reúne tudo o que ele mostra.
			accessibilityLabel={announcedParts.join(", ")}
			onPress={onPress}
			className="gap-two rounded-card bg-surface-mint p-three"
		>
			{/* Com `flex-wrap`, disciplina e chips dividem a linha enquanto cabem; um texto longo leva
			os chips para a linha de baixo, em vez de espremer a disciplina numa coluna estreita. */}
			<View className="flex-row flex-wrap items-start justify-between gap-two">
				<View className="shrink grow">
					<Text className="font-sans-semibold text-text text-title">
						{subject}
					</Text>
					{classGroupAndRoom ? (
						<Text className="font-sans text-caption text-text">
							{classGroupAndRoom}
						</Text>
					) : null}
				</View>
				<View className="shrink items-end gap-one">
					{topic ? <Chip variant="tag" label={topic} /> : null}
					{isCanceled ? (
						<Chip variant="status" tone="error" label={CANCELED_LABEL} />
					) : null}
				</View>
			</View>
			<View className="flex-row items-center justify-between gap-two border-primary border-t pt-two">
				<Text className="flex-1 font-sans text-caption text-text">
					• {dayLabel}
				</Text>
				<Text className="font-sans-medium text-label text-text">
					{timeRange}
				</Text>
			</View>
		</Pressable>
	);
}
