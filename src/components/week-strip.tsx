import { Pressable, Text, View } from "react-native";

import { Spacing } from "@/constants/theme";
import {
	isSameLocalDay,
	localDayAndMonth,
	localDayOfMonth,
	localWeekDays,
	localWeekdayAbbreviation,
	localWeekdayDayAndMonth,
} from "@/lib/dates";

type WeekStripProps = {
	// Qualquer dia da semana exibida, em relógio local: a faixa mostra de segunda a domingo.
	week: Date;
	// Hoje, em relógio local. Fora da semana exibida, nenhum dia fica em destaque.
	today: Date;
	// Recebe o dia tocado, à 0h do relógio local.
	onDayPress: (day: Date) => void;
};

const TODAY_LABEL = "Hoje";

// As pílulas ficam a `gap-one` (4) uma da outra e, num aparelho de 390 de largura, têm cerca de
// 43 de largura. Metade do espaço entre elas, de cada lado, leva a área de toque a 44 sem
// sobrepor a da vizinha.
const DAY_HIT_SLOP = { left: Spacing.half, right: Spacing.half };

/**
 * Faixa de dias da Agenda: os sete dias da semana em pílulas, com o dia de hoje em destaque.
 * Tocar num dia abre os compromissos dele.
 */
export function WeekStrip({ week, today, onDayPress }: WeekStripProps) {
	const days = localWeekDays(week);
	const firstDay = days[0];
	const lastDay = days[days.length - 1];

	return (
		<View className="gap-two">
			{/* O design repete as abreviações acima das pílulas. A linha é só visual: cada pílula já
			diz o dia ao leitor de tela. */}
			<View
				accessibilityElementsHidden
				importantForAccessibility="no-hide-descendants"
				className="flex-row gap-one"
			>
				{days.map((day) => (
					<Text
						key={day.toISOString()}
						className="flex-1 text-center font-sans text-caption text-text"
					>
						{localWeekdayAbbreviation(day)}
					</Text>
				))}
			</View>
			<View
				accessibilityRole="list"
				accessibilityLabel={`Semana de ${localDayAndMonth(firstDay)} a ${localDayAndMonth(lastDay)}`}
				className="flex-row gap-one"
			>
				{days.map((day) => (
					<WeekDay
						key={day.toISOString()}
						day={day}
						isToday={isSameLocalDay(day, today)}
						onPress={() => onDayPress(day)}
					/>
				))}
			</View>
		</View>
	);
}

type WeekDayProps = {
	day: Date;
	isToday: boolean;
	onPress: () => void;
};

function WeekDay({ day, isToday, onPress }: WeekDayProps) {
	const dayLabel = localWeekdayDayAndMonth(day);

	return (
		<Pressable
			accessibilityRole="button"
			// O destaque de hoje é dito em texto, e não só pela cor da pílula.
			accessibilityLabel={isToday ? `${TODAY_LABEL}, ${dayLabel}` : dayLabel}
			accessibilityState={{ selected: isToday }}
			hitSlop={DAY_HIT_SLOP}
			onPress={onPress}
			className={`flex-1 items-center gap-half rounded-full py-two ${isToday ? "bg-primary-dark" : "bg-surface-mint"}`}
		>
			<Text
				className={`font-sans-medium text-caption ${isToday ? "text-on-primary" : "text-primary-dark"}`}
			>
				{localWeekdayAbbreviation(day)}
			</Text>
			<Text
				className={`font-sans-semibold text-title ${isToday ? "text-on-primary" : "text-primary-dark"}`}
			>
				{localDayOfMonth(day)}
			</Text>
		</Pressable>
	);
}
