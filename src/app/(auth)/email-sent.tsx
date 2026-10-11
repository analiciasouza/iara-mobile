import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import MailOpen from "lucide-react-native/icons/mail-open";
import { Text, View } from "react-native";

import { AuthScreen } from "@/components/auth-screen";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextLink } from "@/components/ui/text-link";
import { Colors, Sizes } from "@/constants/theme";
import { useResendPasswordResetLink } from "@/mocks/password-recovery";

const LINK_RESENT_MESSAGE = "Link reenviado. Confira sua caixa de entrada.";

export default function EmailSentScreen() {
	const router = useRouter();
	const { email } = useLocalSearchParams<{ email?: string }>();
	const resendLink = useResendPasswordResetLink();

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
			</View>
			{/* TODO: provisório e fora do design (decisão da usuária em 10 de outubro de 2026). Como a
			recuperação de senha é mockada, nenhum e-mail chega; este botão simula a abertura do link
			para dar acesso à tela "Nova senha". Sai quando o backend entregar a recuperação
			(`TODO.md` 1.1) e o link de verdade abrir a tela. */}
			<Button
				label="Simular abertura do link (provisório)"
				variant="outline"
				onPress={() => router.push("/new-password")}
			/>
		</AuthScreen>
	);
}
