import ChevronDown from "lucide-react-native/icons/chevron-down";
import { useState } from "react";
import { Pressable, Text } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import {
	FIELD_BOX_CLASS,
	type FieldLabelProps,
	FieldShell,
	fieldAccessibilityProps,
} from "./field-shell";
import { OptionListModal, type SelectOption } from "./option-list-modal";

export type { SelectOption } from "./option-list-modal";

type SelectFieldProps<Value extends string | number> = FieldLabelProps & {
	options: readonly SelectOption<Value>[];
	// `null` enquanto nada foi escolhido: o campo mostra o placeholder.
	value: Value | null;
	onChange: (value: Value) => void;
	placeholder?: string;
	disabled?: boolean;
	// O que a lista aberta diz quando não há opção.
	emptyMessage?: string;
};

const DEFAULT_PLACEHOLDER = "Selecionar";

export function SelectField<Value extends string | number>({
	label,
	required,
	optional,
	error,
	helperText,
	options,
	value,
	onChange,
	placeholder = DEFAULT_PLACEHOLDER,
	disabled = false,
	emptyMessage,
}: SelectFieldProps<Value>) {
	const [isOpen, setIsOpen] = useState(false);
	const selectedOption = options.find((option) => option.value === value);
	const closeList = () => setIsOpen(false);

	const selectValue = (selectedValue: Value) => {
		onChange(selectedValue);
		closeList();
	};

	return (
		<FieldShell
			label={label}
			required={required}
			optional={optional}
			error={error}
			helperText={helperText}
		>
			<Pressable
				accessibilityRole="combobox"
				{...fieldAccessibilityProps({
					label,
					required,
					optional,
					error,
					helperText,
				})}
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
			<OptionListModal
				visible={isOpen}
				label={label}
				options={options}
				value={value}
				onSelect={selectValue}
				onRequestClose={closeList}
				emptyMessage={emptyMessage}
			/>
		</FieldShell>
	);
}
