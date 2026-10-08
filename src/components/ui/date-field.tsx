import CalendarDays from "lucide-react-native/icons/calendar-days";

import { localShortDate } from "@/lib/dates";

import { DateTimeField, type DateTimeFieldBaseProps } from "./date-time-field";

const DEFAULT_PLACEHOLDER = "dd/mm/aaaa";

export function DateField({
	placeholder = DEFAULT_PLACEHOLDER,
	...fieldProps
}: DateTimeFieldBaseProps) {
	return (
		<DateTimeField
			{...fieldProps}
			mode="date"
			icon={CalendarDays}
			formatValue={localShortDate}
			placeholder={placeholder}
		/>
	);
}
