import Pencil from "lucide-react-native/icons/pencil";
import { useRef } from "react";
import type { TextInputInstance } from "react-native";

import { IconButton } from "@/components/ui/icon-button";
import { TextField, type TextFieldProps } from "@/components/ui/text-field";

type AnswerCardProps = Omit<TextFieldProps, "variant" | "trailing" | "ref">;

const DEFAULT_PLACEHOLDER = "digite sua resposta";

/**
 * Cartão de resposta da conversa de "Criar Plano com IARA": a pergunta como rótulo, a resposta
 * em um campo de texto e o lápis, que leva o cursor para o campo.
 */
export function AnswerCard({
	label,
	placeholder = DEFAULT_PLACEHOLDER,
	...textFieldProps
}: AnswerCardProps) {
	const inputRef = useRef<TextInputInstance>(null);

	return (
		<TextField
			{...textFieldProps}
			label={label}
			placeholder={placeholder}
			ref={inputRef}
			trailing={
				<IconButton
					icon={Pencil}
					accessibilityLabel={`Editar: ${label}`}
					onPress={() => inputRef.current?.focus()}
				/>
			}
		/>
	);
}
