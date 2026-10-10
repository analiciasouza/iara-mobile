import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { useRequestPasswordResetLink } from "@/mocks/password-recovery";

const forgotPasswordSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, "Informe seu e-mail")
		.pipe(z.email("Informe um e-mail válido, como nome@escola.com")),
});

type ForgotPasswordForm = z.infer<typeof forgotPasswordSchema>;

export default function ForgotPasswordScreen() {
	const router = useRouter();
	const requestLink = useRequestPasswordResetLink();
	const { control, handleSubmit } = useForm<ForgotPasswordForm>({
		resolver: zodResolver(forgotPasswordSchema),
		defaultValues: { email: "" },
	});

	const submit = handleSubmit(({ email }) => {
		requestLink.mutate(
			{ email },
			{
				onSuccess: () =>
					router.push({ pathname: "/email-sent", params: { email } }),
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
						onSubmitEditing={submit}
						error={fieldState.error?.message}
					/>
				)}
			/>
			<Button label="Enviar" loading={requestLink.isPending} onPress={submit} />
		</AuthScreen>
	);
}
