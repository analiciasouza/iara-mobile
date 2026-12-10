import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import {
	FIELD_BOX_CLASS,
	type FieldLabelProps,
	FieldShell,
	fieldAccessibilityProps,
} from "./field-shell";
import { useNativeDateTimePicker } from "./native-date-time-picker";

// Props que `DateField` e `TimeField` repassam sem mudar.
export type DateTimeFieldBaseProps = FieldLabelProps & {
	// Data com os campos do relógio local, como sai do seletor; `null` enquanto nada foi
	// escolhido. A conversão para UTC é de `src/lib/dates.ts`, feita por quem envia à API.
	value: Date | null;
	onChange: (localDate: Date) => void;
	placeholder?: string;
	disabled?: boolean;
};

type DateTimeFieldProps = DateTimeFieldBaseProps & {
	mode: "date" | "time";
	icon: LucideIcon;
	// A formatação vem de `src/lib/dates.ts`: o campo não formata data por conta própria.
	formatValue: (localDate: Date) => string;
	placeholder: string;
};

/** Campo que abre o seletor nativo de data ou de hora; base de `DateField` e `TimeField`. */
export function DateTimeField({
	label,
	required,
	optional,
	error,
	labelHidden,
	mode,
	icon: Icon,
	value,
	onChange,
	formatValue,
	placeholder,
	disabled = false,
}: DateTimeFieldProps) {
	const picker = useNativeDateTimePicker({
		mode,
		title: label,
		value,
		onChange,
	});
	const displayedValue = value ? formatValue(value) : placeholder;

	return (
		<FieldShell
			label={label}
			required={required}
			optional={optional}
			error={error}
			labelHidden={labelHidden}
		>
			<Pressable
				accessibilityRole="button"
				{...fieldAccessibilityProps({ label, required, optional, error })}
				accessibilityValue={{ text: displayedValue }}
				accessibilityState={{ disabled }}
				disabled={disabled}
				onPress={picker.open}
				className={FIELD_BOX_CLASS.outlined}
			>
				<Icon size={Sizes.icon} color={Colors.text} />
				<Text
					numberOfLines={1}
					className={
						value
							? "flex-1 font-sans text-input text-text"
							: "flex-1 font-sans text-input text-text-muted"
					}
				>
					{displayedValue}
				</Text>
			</Pressable>
			{picker.modal}
		</FieldShell>
	);
}
