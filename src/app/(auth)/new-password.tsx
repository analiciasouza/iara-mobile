import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import Circle from "lucide-react-native/icons/circle";
import CircleCheck from "lucide-react-native/icons/circle-check";
import { Controller, useForm, useWatch } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { Colors, TextStyles } from "@/constants/theme";
import { meetsEveryPasswordRule, PASSWORD_RULES } from "@/lib/password-rules";
import { useSetNewPassword } from "@/mocks/password-recovery";

const newPasswordSchema = z
	.object({
		password: z
			.string()
			.min(1, "Informe a nova senha")
			.refine(
				meetsEveryPasswordRule,
				"A senha precisa atender a todos os requisitos da lista",
			),
		passwordConfirmation: z.string().min(1, "Confirme a nova senha"),
	})
	.refine(
		({ password, passwordConfirmation }) => password === passwordConfirmation,
		{
			path: ["passwordConfirmation"],
			message: "As senhas não são iguais. Digite a mesma senha nos dois campos",
		},
	);

type NewPasswordForm = z.infer<typeof newPasswordSchema>;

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

const RULE_ICON_SIZE = TextStyles.caption.lineHeight;

export default function NewPasswordScreen() {
	const router = useRouter();
	const setNewPassword = useSetNewPassword();
	const { control, handleSubmit } = useForm<NewPasswordForm>({
		resolver: zodResolver(newPasswordSchema),
		defaultValues: { password: "", passwordConfirmation: "" },
	});
	const typedPassword = useWatch({ control, name: "password" });

	const submit = handleSubmit(({ password }) => {
		setNewPassword.mutate(
			{ password },
			{
				onSuccess: () =>
					router.dismissTo({
						pathname: "/login",
						params: { passwordChanged: "true" },
					}),
			},
		);
	});

	return (
		<AuthScreen onBackPress={router.back}>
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
							onSubmitEditing={submit}
							error={fieldState.error?.message}
						/>
					)}
				/>
			</View>
			<View className="gap-one">
				{PASSWORD_RULES.map((rule) => {
					const isMet = rule.isMet(typedPassword);
					const RuleIcon = isMet ? CircleCheck : Circle;
					return (
						<View
							key={rule.id}
							accessible
							// A situação vai no texto lido, não só no ícone.
							accessibilityLabel={`${rule.label}: ${isMet ? "atendido" : "pendente"}`}
							className="flex-row items-center gap-two"
						>
							<RuleIcon size={RULE_ICON_SIZE} color={Colors.link} />
							<Text className="font-sans text-caption text-text">
								{rule.label}
							</Text>
						</View>
					);
				})}
			</View>
			<Button
				label="Criar nova senha"
				loading={setNewPassword.isPending}
				onPress={submit}
			/>
			<TextLink
				label="Cancelar"
				tone="error"
				role="button"
				centered
				onPress={() => router.dismissTo("/login")}
			/>
		</AuthScreen>
	);
}
