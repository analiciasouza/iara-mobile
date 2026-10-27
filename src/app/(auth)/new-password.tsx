import { zodResolver } from "@hookform/resolvers/zod";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { useConfirmPasswordReset } from "@/api/password";
import { AuthScreen } from "@/components/auth-screen";
import { PasswordRuleChecklist } from "@/components/password-rule-checklist";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { useGoBack } from "@/hooks/use-go-back";
import { formApiErrors } from "@/lib/form-api-errors";
import {
	newPasswordSchema,
	PASSWORDS_DIFFER_MESSAGE,
} from "@/lib/form-schemas";

const newPasswordFormSchema = z
	.object({
		password: newPasswordSchema,
		passwordConfirmation: z.string().min(1, "Confirme a nova senha"),
	})
	.refine(
		({ password, passwordConfirmation }) => password === passwordConfirmation,
		{ path: ["passwordConfirmation"], message: PASSWORDS_DIFFER_MESSAGE },
	);

type NewPasswordForm = z.infer<typeof newPasswordFormSchema>;

// Só a senha tem campo na tela. O link inválido ou vencido (`token`) e o `uid` vão para o alerta.
const API_NEW_PASSWORD_FIELD = "new_password";
const API_FIELDS = [API_NEW_PASSWORD_FIELD] as const;

const LOGIN_ROUTE = "/login";

// Senha não é palavra: maiúscula automática e corretor alterariam o que foi digitado. O design
// não mostra o olho nestes dois campos, por isso não são `PasswordField`.
const NEW_PASSWORD_INPUT_PROPS = {
	variant: "filled",
	secureTextEntry: true,
	autoCapitalize: "none",
	autoCorrect: false,
	autoComplete: "new-password",
	textContentType: "newPassword",
} as const;

/**
 * Aberta pelo link do e-mail (`iara://new-password?uid=...&token=...`), que serve também à
 * primeira senha do professor convidado.
 */
export default function NewPasswordScreen() {
	const router = useRouter();
	// Quem abre pelo link do e-mail não tem tela anterior: o voltar leva ao login.
	const goBack = useGoBack(LOGIN_ROUTE);
	const { uid, token } = useLocalSearchParams<{
		uid?: string;
		token?: string;
	}>();
	const confirmReset = useConfirmPasswordReset();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError } = useForm<NewPasswordForm>({
		resolver: zodResolver(newPasswordFormSchema),
		defaultValues: { password: "", passwordConfirmation: "" },
	});
	const typedPassword = useWatch({ control, name: "password" });

	// Sem o `uid` e o `token` do link não há como definir a senha: a pessoa pede um link novo.
	if (!uid || !token) {
		return <Redirect href="/forgot-password" />;
	}

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		const passwordMessage = fieldErrors[API_NEW_PASSWORD_FIELD];
		if (passwordMessage) {
			setError("password", { message: passwordMessage });
		}
		setFormError(formMessage);
	};

	const submit = handleSubmit(({ password }) => {
		setFormError(null);
		confirmReset.mutate(
			{ uid, token, new_password: password },
			{
				onSuccess: () =>
					router.dismissTo({
						pathname: LOGIN_ROUTE,
						params: { passwordChanged: "true" },
					}),
				onError: showFailure,
			},
		);
	});

	return (
		<AuthScreen onBackPress={goBack}>
			<Text
				accessibilityRole="header"
				className="font-sans-semibold text-title text-text"
			>
				Nova senha
			</Text>
			<View className="gap-three">
				<Controller
					control={control}
					name="password"
					render={({ field, fieldState }) => (
						<TextField
							{...NEW_PASSWORD_INPUT_PROPS}
							label="Crie uma senha forte"
							returnKeyType="next"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="passwordConfirmation"
					render={({ field, fieldState }) => (
						<TextField
							{...NEW_PASSWORD_INPUT_PROPS}
							label="Confirme sua senha"
							returnKeyType="send"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							onSubmitEditing={() => submit()}
							error={fieldState.error?.message}
						/>
					)}
				/>
			</View>
			<PasswordRuleChecklist password={typedPassword} />
			{formError ? <FormAlert message={formError} /> : null}
			<Button
				label="Criar nova senha"
				loading={confirmReset.isPending}
				onPress={submit}
			/>
			<TextLink
				label="Cancelar"
				tone="error"
				role="button"
				centered
				onPress={() => router.dismissTo(LOGIN_ROUTE)}
			/>
		</AuthScreen>
	);
}
