import DateTimePicker, {
	DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { type ReactNode, useState } from "react";
import { Platform, Text, View } from "react-native";

import { Button } from "./button";
import { ModalCard } from "./modal-card";

type NativeDateTimePickerOptions = {
	mode: "date" | "time";
	// Título do cartão do seletor no iOS: de que campo é a escolha.
	title: string;
	// Data com os campos do relógio local; `null` abre o seletor no momento atual.
	value: Date | null;
	onChange: (localDate: Date) => void;
};

type NativeDateTimePicker = {
	open: () => void;
	// O seletor do iOS, para desenhar junto de quem o abre; `null` com ele fechado e no Android.
	modal: ReactNode;
};

const PICKER_LOCALE = "pt-BR";

/**
 * Seletor nativo de data ou de hora, para qualquer controle que o abra. No Android é o diálogo
 * do sistema; no iOS, a roda dentro de um cartão com "Confirmar" e "Cancelar".
 */
export function useNativeDateTimePicker({
	mode,
	title,
	value,
	onChange,
}: NativeDateTimePickerOptions): NativeDateTimePicker {
	// Só o iOS usa: o seletor dele é uma view que muda a cada giro da roda, então a escolha
	// fica em rascunho até "Confirmar". `null` é o seletor fechado.
	const [draftDate, setDraftDate] = useState<Date | null>(null);

	const close = () => setDraftDate(null);

	const open = () => {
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
		close();
	};

	const modal = draftDate ? (
		<ModalCard visible onRequestClose={close} onBackdropPress={close}>
			<View className="gap-three">
				<Text
					accessibilityRole="header"
					className="text-center font-sans-semibold text-text text-title"
				>
					{title}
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
					<Button label="Confirmar" onPress={() => confirmDraft(draftDate)} />
					<Button label="Cancelar" variant="neutral" onPress={close} />
				</View>
			</View>
		</ModalCard>
	) : null;

	return { open, modal };
}
