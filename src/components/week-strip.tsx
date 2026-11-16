import { Pressable, Text, View } from "react-native";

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
	// Hoje, em relógio local. Fora da semana exibida, nenhum dia é marcado como hoje.
	today: Date;
	// Dia selecionado, em relógio local: a pílula em destaque. Fora da semana, nenhuma fica.
	selectedDay: Date;
	onSelectDay: (day: Date) => void;
};

const TODAY_LABEL = "Hoje";

/**
 * Faixa de dias da Agenda: os sete dias da semana em pílulas tocáveis, com o dia selecionado em
 * destaque e o dia de hoje marcado por uma borda.
 */
export function WeekStrip({
	week,
	today,
	selectedDay,
	onSelectDay,
}: WeekStripProps) {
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
						isSelected={isSameLocalDay(day, selectedDay)}
						onPress={() => onSelectDay(day)}
					/>
				))}
			</View>
		</View>
	);
}

type WeekDayProps = {
	day: Date;
	isToday: boolean;
	isSelected: boolean;
	onPress: () => void;
};

// A borda existe em toda pílula, para o destaque de hoje não mudar o tamanho dela: nos demais
// dias ela tem a cor do fundo.
function pillClass(isToday: boolean, isSelected: boolean): string {
	if (isSelected) {
		return "border-primary-dark bg-primary-dark";
	}
	return isToday
		? "border-primary-dark bg-surface-mint"
		: "border-surface-mint bg-surface-mint";
}

function WeekDay({ day, isToday, isSelected, onPress }: WeekDayProps) {
	const dayLabel = localWeekdayDayAndMonth(day);
	const textColorClass = isSelected ? "text-on-primary" : "text-primary-dark";

	return (
		<Pressable
			accessibilityRole="button"
			// Hoje é dito em texto, e não só pela borda da pílula.
			accessibilityLabel={isToday ? `${TODAY_LABEL}, ${dayLabel}` : dayLabel}
			accessibilityState={{ selected: isSelected }}
			onPress={onPress}
			className={`min-h-touch flex-1 items-center justify-center gap-half rounded-full border-2 py-two ${pillClass(isToday, isSelected)}`}
		>
			<Text className={`font-sans-medium text-caption ${textColorClass}`}>
				{localWeekdayAbbreviation(day)}
			</Text>
			<Text className={`font-sans-semibold text-title ${textColorClass}`}>
				{localDayOfMonth(day)}
			</Text>
		</Pressable>
	);
}
