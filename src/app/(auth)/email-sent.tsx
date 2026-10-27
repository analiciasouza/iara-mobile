import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import MailOpen from "lucide-react-native/icons/mail-open";
import { Text, View } from "react-native";

import { useRequestPasswordReset } from "@/api/password";
import { AuthScreen } from "@/components/auth-screen";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { Colors, Sizes } from "@/constants/theme";
import { apiErrorMessage } from "@/lib/api-error-message";

const LINK_RESENT_MESSAGE = "Link reenviado. Confira sua caixa de entrada.";

export default function EmailSentScreen() {
	const router = useRouter();
	const { email } = useLocalSearchParams<{ email?: string }>();
	// Reenviar é pedir o link de novo, pelo mesmo endpoint de "Esqueceu a senha?".
	const resendLink = useRequestPasswordReset();

	// Sem o e-mail não há o que mostrar nem para onde reenviar: a pessoa volta a informá-lo.
	if (!email) {
		return <Redirect href="/forgot-password" />;
	}

	return (
		<AuthScreen onBackPress={router.back}>
			<Text
				accessibilityRole="header"
				className="font-sans-semibold text-title text-text"
			>
				Email enviado
			</Text>
			<View className="items-center gap-three">
				{/* TODO: o design mostra uma ilustração grande de envelope aberto, com raios. Não há o
				arquivo dela nem token para o tamanho: por enquanto, o ícone no tamanho padrão. */}
				<View
					accessible={false}
					importantForAccessibility="no-hide-descendants"
				>
					<MailOpen size={Sizes.icon} color={Colors["primary-dark"]} />
				</View>
				<Text className="text-center font-sans text-label text-text">
					Enviamos um link de confirmação para:
				</Text>
				<Text className="text-center font-sans text-label text-link">
					{email}
				</Text>
				<Text className="text-center font-sans text-label text-text">
					Por favor, verifique sua caixa de entrada e clique no link para ativar
					sua conta.
				</Text>
			</View>
			<View className="items-center">
				<Text className="text-center font-sans text-label text-text">
					Não recebeu o email?
				</Text>
				<TextLink
					label="Clique aqui para reenviar"
					role="button"
					centered
					disabled={resendLink.isPending}
					onPress={() => resendLink.mutate({ email })}
				/>
				{resendLink.isSuccess ? (
					<FormAlert tone="success" message={LINK_RESENT_MESSAGE} />
				) : null}
				{resendLink.isError ? (
					<FormAlert message={apiErrorMessage(resendLink.error)} />
				) : null}
			</View>
		</AuthScreen>
	);
}
