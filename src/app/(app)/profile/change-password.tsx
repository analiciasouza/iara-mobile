import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { View } from "react-native";
import { z } from "zod";

import { useChangePassword } from "@/api/password";
import { CurvedHeader } from "@/components/curved-header";
import { PasswordRuleChecklist } from "@/components/password-rule-checklist";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { OfflineNotice } from "@/components/ui/offline-notice";
import { PasswordField } from "@/components/ui/password-field";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { formApiErrors } from "@/lib/form-api-errors";
import {
	newPasswordSchema,
	PASSWORDS_DIFFER_MESSAGE,
} from "@/lib/form-schemas";
import { SETTINGS_NOTICE_PARAM } from "@/lib/settings-notice";

const SCREEN_TITLE = "Alterar Senha";
const SETTINGS_ROUTE = "/profile/settings";

const changePasswordSchema = z
	.object({
		currentPassword: z.string().min(1, "Informe a senha atual"),
		newPassword: newPasswordSchema,
		newPasswordConfirmation: z.string().min(1, "Confirme a nova senha"),
	})
	.refine(
		({ newPassword, newPasswordConfirmation }) =>
			newPassword === newPasswordConfirmation,
		{ path: ["newPasswordConfirmation"], message: PASSWORDS_DIFFER_MESSAGE },
	);

type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

// O backend aponta o erro pelo nome do campo dele: a senha atual errada vem em `current_password`.
const FORM_FIELD_BY_API_FIELD = {
	current_password: "currentPassword",
	new_password: "newPassword",
} as const satisfies Record<string, keyof ChangePasswordForm>;

type ApiField = keyof typeof FORM_FIELD_BY_API_FIELD;
const API_FIELDS = Object.keys(FORM_FIELD_BY_API_FIELD) as ApiField[];

// TODO: o design não desenhou esta tela (decisão da usuária em 24 de outubro de 2026 de criá-la):
// ela segue o visual dos formulários do app, com a lista de requisitos de "Nova senha".
export default function ChangePasswordScreen() {
	const router = useRouter();
	const goBack = useGoBack(SETTINGS_ROUTE);
	// Sem rede o envio fica desabilitado, e o que foi digitado continua nos campos.
	const canWrite = useCanWrite();
	const changePassword = useChangePassword();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError } = useForm<ChangePasswordForm>({
		resolver: zodResolver(changePasswordSchema),
		defaultValues: {
			currentPassword: "",
			newPassword: "",
			newPasswordConfirmation: "",
		},
	});
	const typedNewPassword = useWatch({ control, name: "newPassword" });

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		for (const apiField of API_FIELDS) {
			const message = fieldErrors[apiField];
			if (message) {
				setError(FORM_FIELD_BY_API_FIELD[apiField], { message });
			}
		}
		setFormError(formMessage);
	};

	const submit = handleSubmit(({ currentPassword, newPassword }) => {
		setFormError(null);
		changePassword.mutate(
			{ current_password: currentPassword, new_password: newPassword },
			{
				onSuccess: () =>
					router.dismissTo({
						pathname: SETTINGS_ROUTE,
						params: { [SETTINGS_NOTICE_PARAM]: "password-changed" },
					}),
				onError: showFailure,
			},
		);
	});

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-four py-four">
				{canWrite ? null : <OfflineNotice />}
				<View className="gap-three">
					<Controller
						control={control}
						name="currentPassword"
						render={({ field, fieldState }) => (
							<PasswordField
								label="Senha atual"
								autoComplete="current-password"
								textContentType="password"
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
						name="newPassword"
						render={({ field, fieldState }) => (
							<PasswordField
								label="Nova senha"
								autoComplete="new-password"
								textContentType="newPassword"
								returnKeyType="next"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
					<PasswordRuleChecklist password={typedNewPassword} />
					<Controller
						control={control}
						name="newPasswordConfirmation"
						render={({ field, fieldState }) => (
							<PasswordField
								label="Confirmar nova senha"
								autoComplete="new-password"
								textContentType="newPassword"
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
				{formError ? <FormAlert message={formError} /> : null}
				<Button
					label="Salvar alterações"
					loading={changePassword.isPending}
					disabled={!canWrite}
					onPress={submit}
				/>
			</View>
		</Screen>
	);
}
