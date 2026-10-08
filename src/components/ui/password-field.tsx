import Eye from "lucide-react-native/icons/eye";
import EyeOff from "lucide-react-native/icons/eye-off";
import { useState } from "react";

import { IconButton } from "./icon-button";
import { TextField, type TextFieldProps } from "./text-field";

type PasswordFieldProps = Omit<TextFieldProps, "secureTextEntry" | "trailing">;

export function PasswordField({
	// Senha não é palavra: maiúscula automática e corretor alterariam o que foi digitado.
	autoCapitalize = "none",
	autoCorrect = false,
	...textFieldProps
}: PasswordFieldProps) {
	const [isPasswordVisible, setIsPasswordVisible] = useState(false);

	return (
		<TextField
			{...textFieldProps}
			autoCapitalize={autoCapitalize}
			autoCorrect={autoCorrect}
			secureTextEntry={!isPasswordVisible}
			trailing={
				<IconButton
					icon={isPasswordVisible ? EyeOff : Eye}
					accessibilityLabel={
						isPasswordVisible ? "Ocultar senha" : "Mostrar senha"
					}
					onPress={() => setIsPasswordVisible((isVisible) => !isVisible)}
				/>
			}
		/>
	);
}
