import { zodResolver } from "@hookform/resolvers/zod";
import { useLocalSearchParams, useRouter } from "expo-router";
import Info from "lucide-react-native/icons/info";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { ApiError } from "@/api/client";
import { useAuth } from "@/auth/auth-context";
import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { PasswordField } from "@/components/ui/password-field";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { formApiErrors } from "@/lib/form-api-errors";

const loginSchema = z.object({
	email: z
		.string()
		.trim()
		.min(1, "Informe seu e-mail")
		.pipe(z.email("Informe um e-mail válido, como nome@escola.com")),
	password: z.string().min(1, "Informe sua senha"),
});

type LoginForm = z.infer<typeof loginSchema>;

const LOGIN_FIELDS = ["email", "password"] as const;

const INVALID_CREDENTIALS_MESSAGE =
	"E-mail ou senha incorretos. Confira os dados e tente novamente.";
const ADMIN_NOT_ALLOWED_MESSAGE =
	"Este aplicativo é para professores. Administradores devem acessar o gerenciador web.";
const PASSWORD_CHANGED_MESSAGE = "Senha alterada. Entre com a nova senha.";

// O login é anônimo, então o 401 dele nunca passa pela renovação de sessão: aqui ele só pode
// significar e-mail ou senha errados.
function isInvalidCredentials(error: unknown): boolean {
	return error instanceof ApiError && error.code === "UNAUTHENTICATED";
}

export default function LoginScreen() {
	const router = useRouter();
	const { signIn } = useAuth();
	// Vem da tela "Nova senha", depois de a troca ser concluída.
	const { passwordChanged } = useLocalSearchParams<{
		passwordChanged?: string;
	}>();
	const [formError, setFormError] = useState<string | null>(null);
	const {
		control,
		handleSubmit,
		setError,
		formState: { isSubmitting, submitCount },
	} = useForm<LoginForm>({
		resolver: zodResolver(loginSchema),
		defaultValues: { email: "", password: "" },
	});

	const showFailure = (error: unknown) => {
		if (isInvalidCredentials(error)) {
			setFormError(INVALID_CREDENTIALS_MESSAGE);
			return;
		}
		const { fieldErrors, formMessage } = formApiErrors(error, LOGIN_FIELDS);
		for (const field of LOGIN_FIELDS) {
			const message = fieldErrors[field];
			if (message) {
				setError(field, { message });
			}
		}
		setFormError(formMessage);
	};

	const signInWithForm = handleSubmit(async (credentials) => {
		setFormError(null);
		try {
			// Com a sessão aberta, quem troca de tela é o auth gate do layout raiz.
			const outcome = await signIn(credentials);
			if (outcome === "admin-not-allowed") {
				setFormError(ADMIN_NOT_ALLOWED_MESSAGE);
			}
		} catch (error) {
			showFailure(error);
		}
	});

	// O botão e o teclado disparam o envio e não esperam por ele: o andamento chega pela
	// `isSubmitting`, e todo erro já é tratado dentro do envio.
	const submit = () => {
		void signInWithForm();
	};

	// O aviso de senha alterada vale até a primeira tentativa de entrar.
	const showPasswordChanged =
		passwordChanged !== undefined && submitCount === 0;

	return (
		<AuthScreen showLogo>
			<View className="gap-one">
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-title text-text"
				>
					Bem-Vindo
				</Text>
				<Text className="font-sans text-caption text-text">
					Conecte-se e retome sua jornada no seu próprio ritmo.
				</Text>
			</View>
			{showPasswordChanged ? (
				<FormAlert tone="success" message={PASSWORD_CHANGED_MESSAGE} />
			) : null}
			<View className="gap-three">
				<Controller
					control={control}
					name="email"
					render={({ field, fieldState }) => (
						<TextField
							label="Digite seu e-mail"
							variant="filled"
							keyboardType="email-address"
							autoCapitalize="none"
							autoCorrect={false}
							autoComplete="email"
							textContentType="emailAddress"
							returnKeyType="next"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<View>
					<Controller
						control={control}
						name="password"
						render={({ field, fieldState }) => (
							<PasswordField
								label="Digite sua senha"
								variant="filled"
								autoComplete="current-password"
								textContentType="password"
								returnKeyType="go"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								onSubmitEditing={submit}
								error={fieldState.error?.message}
							/>
						)}
					/>
					<TextLink
						label="Esqueci minha senha"
						icon={Info}
						onPress={() => router.push("/forgot-password")}
					/>
				</View>
			</View>
			{formError ? <FormAlert message={formError} /> : null}
			<Button label="Entrar" loading={isSubmitting} onPress={submit} />
		</AuthScreen>
	);
}
