import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { useRequestPasswordReset } from "@/api/password";
import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextField } from "@/components/ui/text-field";
import { formApiErrors } from "@/lib/form-api-errors";

const forgotPasswordSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, "Informe seu e-mail")
		.pipe(z.email("Informe um e-mail válido, como nome@escola.com")),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

const FORGOT_PASSWORD_FIELDS = ["email"] as const;

export default function ForgotPasswordScreen() {
	const router = useRouter();
	const requestLink = useRequestPasswordReset();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError } = useForm<ForgotPasswordForm>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: "" },
	});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(
			error,
			FORGOT_PASSWORD_FIELDS,
		);
		if (fieldErrors.email) {
			setError("email", { message: fieldErrors.email });
		}
		setFormError(formMessage);
	};

	// O backend responde `204` mesmo para e-mail sem cadastro: o erro aqui é de formato, de limite
	// de pedidos ou de rede, e o e-mail digitado continua no campo.
	const submit = handleSubmit(({ email }) => {
		setFormError(null);
		requestLink.mutate(
			{ email },
			{
				onSuccess: () =>
					router.push({ pathname: "/email-sent", params: { email } }),
				onError: showFailure,
			},
		);
	});

	return (
		<AuthScreen showLogo onBackPress={router.back}>
			<View className="gap-one">
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-title text-text"
				>
					Esqueceu a senha?
				</Text>
				<Text className="font-sans text-caption text-text">
					Digite o e-mail cadastrado e enviaremos o link para você criar uma
					nova senha.
				</Text>
			</View>
			<Controller
				control={control}
				name="email"
				render={({ field, fieldState }) => (
					<TextField
						label="Digite seu e-mail."
						variant="filled"
						keyboardType="email-address"
						autoCapitalize="none"
						autoCorrect={false}
						autoComplete="email"
						textContentType="emailAddress"
						returnKeyType="send"
						value={field.value}
						onChangeText={field.onChange}
						onBlur={field.onBlur}
						onSubmitEditing={() => submit()}
						error={fieldState.error?.message}
					/>
				)}
			/>
			{formError ? <FormAlert message={formError} /> : null}
			<Button label="Enviar" loading={requestLink.isPending} onPress={submit} />
		</AuthScreen>
	);
}
