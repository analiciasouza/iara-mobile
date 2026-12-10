import type { ReactNode, Ref } from "react";
import {
	TextInput,
	type TextInputInstance,
	type TextInputProps,
	View,
} from "react-native";

import { Colors } from "@/constants/theme";

import {
	FIELD_BOX_CLASS,
	type FieldLabelProps,
	FieldShell,
	type FieldVariant,
	fieldAccessibilityProps,
} from "./field-shell";

// Rótulo, dica e estado de acessibilidade são montados pelo campo a partir de `label`,
// `required` e `error`; aceitar os mesmos por prop permitiria desligar o anúncio do erro.
type ForwardedTextInputProps = Omit<
	TextInputProps,
	| "accessibilityLabel"
	| "accessibilityHint"
	| "accessibilityState"
	| "className"
	| "placeholderTextColor"
	| "style"
>;

export type TextFieldProps = ForwardedTextInputProps &
	FieldLabelProps & {
		variant?: FieldVariant;
		// Controle no fim da caixa, depois do texto (o olho do campo de senha).
		trailing?: ReactNode;
		ref?: Ref<TextInputInstance>;
	};

export function TextField({
	label,
	required,
	optional,
	error,
	variant = "outlined",
	trailing,
	ref,
	editable = true,
	...textInputProps
}: TextFieldProps) {
	return (
		<FieldShell
			label={label}
			required={required}
			optional={optional}
			error={error}
		>
			<View className={FIELD_BOX_CLASS[variant]}>
				<TextInput
					{...textInputProps}
					ref={ref}
					editable={editable}
					{...fieldAccessibilityProps({ label, required, optional, error })}
					accessibilityState={{ disabled: !editable }}
					placeholderTextColor={Colors["text-muted"]}
					className="flex-1 font-sans text-input text-text"
				/>
				{trailing}
			</View>
		</FieldShell>
	);
}
