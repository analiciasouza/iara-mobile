import CalendarDays from "lucide-react-native/icons/calendar-days";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { Pressable, Text } from "react-native";

import { useNativeDateTimePicker } from "@/components/ui/native-date-time-picker";
import { Colors, Sizes } from "@/constants/theme";
import { localLongDate } from "@/lib/dates";

type DateSelectorProps = {
	// Dia escolhido, com os campos do relógio local.
	value: Date;
	onChange: (localDay: Date) => void;
};

const SELECTOR_LABEL = "Data das aulas";

/**
 * Pílula do cabeçalho de "Minhas Aulas": mostra o dia por extenso e abre o seletor nativo de
 * data. Fica sobre o fundo `primary-dark` do cabeçalho curvo.
 */
export function DateSelector({ value, onChange }: DateSelectorProps) {
	const picker = useNativeDateTimePicker({
		mode: "date",
		title: SELECTOR_LABEL,
		value,
		onChange,
	});
	const displayedDate = localLongDate(value);

	return (
		<>
			<Pressable
				accessibilityRole="button"
				accessibilityLabel={SELECTOR_LABEL}
				accessibilityValue={{ text: displayedDate }}
				onPress={picker.open}
				className="min-h-touch flex-row items-center justify-center gap-two rounded-full bg-primary px-three"
			>
				<CalendarDays size={Sizes.icon} color={Colors["on-primary"]} />
				<Text className="font-sans-medium text-label text-on-primary">
					{displayedDate}
				</Text>
				<ChevronDown size={Sizes.icon} color={Colors["on-primary"]} />
			</Pressable>
			{picker.modal}
		</>
	);
}
