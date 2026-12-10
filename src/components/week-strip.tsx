import { Text, View } from "react-native";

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
};

const TODAY_LABEL = "Hoje";

/**
 * Faixa de dias da Agenda: os sete dias da semana em pílulas, com o dia de hoje em destaque. Só
 * exibe, não é tocável.
 */
export function WeekStrip({ week, today }: WeekStripProps) {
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
					/>
				))}
			</View>
		</View>
	);
}

type WeekDayProps = {
	day: Date;
	isToday: boolean;
};

function WeekDay({ day, isToday }: WeekDayProps) {
	const dayLabel = localWeekdayDayAndMonth(day);

	return (
		<View
			accessible
			// O destaque de hoje é dito em texto, e não só pela cor da pílula.
			accessibilityLabel={isToday ? `${TODAY_LABEL}, ${dayLabel}` : dayLabel}
			accessibilityState={{ selected: isToday }}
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
		</View>
	);
}
