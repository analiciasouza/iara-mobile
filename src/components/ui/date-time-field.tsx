import DateTimePicker, {
	DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import type { LucideIcon } from "lucide-react-native";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { Button } from "./button";
import {
	FIELD_BOX_CLASS,
	type FieldLabelProps,
	FieldShell,
	fieldAccessibilityProps,
} from "./field-shell";
import { ModalCard } from "./modal-card";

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

const PICKER_LOCALE = "pt-BR";

/** Campo que abre o seletor nativo de data ou de hora; base de `DateField` e `TimeField`. */
export function DateTimeField({
	label,
	required,
	optional,
	error,
	mode,
	icon: Icon,
	value,
	onChange,
	formatValue,
	placeholder,
	disabled = false,
}: DateTimeFieldProps) {
	// Só o iOS usa: o seletor dele é uma view que muda a cada giro da roda, então a escolha
	// fica em rascunho até "Confirmar". `null` é o seletor fechado.
	const [draftDate, setDraftDate] = useState<Date | null>(null);
	const displayedValue = value ? formatValue(value) : placeholder;

	const closePicker = () => setDraftDate(null);

	const openPicker = () => {
		// O seletor nativo exige uma data inicial: sem valor, abre no momento atual.
		const initialDate = value ?? new Date();

		if (Platform.OS !== "android") {
			setDraftDate(initialDate);
			return;
		}

		// No Android o seletor é um diálogo do sistema, aberto por chamada e não por
		// renderização. Cancelar não chama nada, e o valor fica como estava.
		DateTimePickerAndroid.open({
			mode,
			value: initialDate,
			is24Hour: true,
			onValueChange: (_event, pickedDate) => onChange(pickedDate),
		});
	};

	const confirmDraft = (confirmedDate: Date) => {
		onChange(confirmedDate);
		closePicker();
	};

	return (
		<FieldShell
			label={label}
			required={required}
			optional={optional}
			error={error}
		>
			<Pressable
				accessibilityRole="button"
				{...fieldAccessibilityProps({ label, required, optional, error })}
				accessibilityValue={{ text: displayedValue }}
				accessibilityState={{ disabled }}
				disabled={disabled}
				onPress={openPicker}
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
			{draftDate ? (
				<ModalCard
					visible
					onRequestClose={closePicker}
					onBackdropPress={closePicker}
				>
					<View className="gap-three">
						<Text
							accessibilityRole="header"
							className="text-center font-sans-semibold text-text text-title"
						>
							{label}
						</Text>
						<DateTimePicker
							mode={mode}
							value={draftDate}
							display="spinner"
							locale={PICKER_LOCALE}
							// O app só tem tema claro: sem isto, com o sistema em modo escuro, a roda
							// sairia com texto claro sobre o cartão claro.
							themeVariant="light"
							onValueChange={(_event, pickedDate) => setDraftDate(pickedDate)}
						/>
						<View className="gap-two">
							<Button
								label="Confirmar"
								onPress={() => confirmDraft(draftDate)}
							/>
							<Button
								label="Cancelar"
								variant="neutral"
								onPress={closePicker}
							/>
						</View>
					</View>
				</ModalCard>
			) : null}
		</FieldShell>
	);
}
