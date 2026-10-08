import Check from "lucide-react-native/icons/check";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import { useState } from "react";
import { FlatList, Pressable, Text } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import {
	FIELD_BOX_CLASS,
	type FieldLabelProps,
	FieldShell,
	fieldAccessibilityProps,
} from "./field-shell";
import { ModalCard } from "./modal-card";

export type SelectOption<Value extends string | number> = {
	label: string;
	value: Value;
};

type SelectFieldProps<Value extends string | number> = FieldLabelProps & {
	options: readonly SelectOption<Value>[];
	// `null` enquanto nada foi escolhido: o campo mostra o placeholder.
	value: Value | null;
	onChange: (value: Value) => void;
	placeholder?: string;
	disabled?: boolean;
};

const DEFAULT_PLACEHOLDER = "Selecionar";

export function SelectField<Value extends string | number>({
	label,
	required,
	optional,
	error,
	options,
	value,
	onChange,
	placeholder = DEFAULT_PLACEHOLDER,
	disabled = false,
}: SelectFieldProps<Value>) {
	const [isOpen, setIsOpen] = useState(false);
	const selectedOption = options.find((option) => option.value === value);
	const closeList = () => setIsOpen(false);

	const selectOption = (option: SelectOption<Value>) => {
		onChange(option.value);
		closeList();
	};

	return (
		<FieldShell
			label={label}
			required={required}
			optional={optional}
			error={error}
		>
			<Pressable
				accessibilityRole="combobox"
				{...fieldAccessibilityProps({ label, required, optional, error })}
				accessibilityValue={{ text: selectedOption?.label ?? placeholder }}
				accessibilityState={{ expanded: isOpen, disabled }}
				disabled={disabled}
				onPress={() => setIsOpen(true)}
				className={FIELD_BOX_CLASS.outlined}
			>
				<Text
					numberOfLines={1}
					className={
						selectedOption
							? "flex-1 font-sans text-input text-text"
							: "flex-1 font-sans text-input text-text-muted"
					}
				>
					{selectedOption?.label ?? placeholder}
				</Text>
				<ChevronDown size={Sizes.icon} color={Colors.text} />
			</Pressable>
			<ModalCard
				visible={isOpen}
				onRequestClose={closeList}
				onBackdropPress={closeList}
			>
				<FlatList
					accessibilityRole="radiogroup"
					accessibilityLabel={label}
					data={options}
					keyExtractor={(option) => String(option.value)}
					renderItem={({ item: option }) => {
						const isSelected = option.value === value;

						return (
							<Pressable
								accessibilityRole="radio"
								accessibilityLabel={option.label}
								accessibilityState={{ checked: isSelected }}
								onPress={() => selectOption(option)}
								className="min-h-touch flex-row items-center gap-two"
							>
								<Text className="flex-1 font-sans text-input text-text">
									{option.label}
								</Text>
								{/* A marca é um ícone, e não só uma cor, para a seleção não depender de cor. */}
								{isSelected ? (
									<Check size={Sizes.icon} color={Colors.primary} />
								) : null}
							</Pressable>
						);
					}}
				/>
			</ModalCard>
		</FieldShell>
	);
}
