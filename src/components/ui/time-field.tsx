import Clock from "lucide-react-native/icons/clock";

import { localShortTime } from "@/lib/dates";

import { DateTimeField, type DateTimeFieldBaseProps } from "./date-time-field";

const DEFAULT_PLACEHOLDER = "--:--";

export function TimeField({
	placeholder = DEFAULT_PLACEHOLDER,
	...fieldProps
}: DateTimeFieldBaseProps) {
	return (
		<DateTimeField
			{...fieldProps}
			mode="time"
			icon={Clock}
			formatValue={localShortTime}
			placeholder={placeholder}
		/>
	);
}
