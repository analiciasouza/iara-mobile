import { useLocalSearchParams, useRouter } from "expo-router";
import Info from "lucide-react-native/icons/info";
import KeyRound from "lucide-react-native/icons/key-round";
import LogOut from "lucide-react-native/icons/log-out";
import Tag from "lucide-react-native/icons/tag";
import UserRoundCog from "lucide-react-native/icons/user-round-cog";
import { useState } from "react";
import { View } from "react-native";

import { useAuth } from "@/auth/auth-context";
import { CurvedHeader } from "@/components/curved-header";
import { Screen } from "@/components/screen";
import { SettingsRow } from "@/components/settings-row";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormAlert } from "@/components/ui/form-alert";
import { SectionTitle } from "@/components/ui/section-title";
import { useGoBack } from "@/hooks/use-go-back";
import { appVersion } from "@/lib/app-version";
import {
	SETTINGS_NOTICE_PARAM,
	settingsNoticeMessage,
} from "@/lib/settings-notice";

const SCREEN_TITLE = "Configurações";
const SIGN_OUT_CONFIRMATION_TITLE = "Deseja sair da sua conta?";
const SIGN_OUT_FAILED_MESSAGE =
	"Não foi possível sair da conta neste aparelho. Tente novamente.";

export default function SettingsScreen() {
	const router = useRouter();
	const goBack = useGoBack("/profile");
	const { signOut } = useAuth();
	// Vem de "Alterar Senha" ou de "Alterar Meus Dados", depois de a alteração ser concluída.
	const params = useLocalSearchParams<{
		[SETTINGS_NOTICE_PARAM]?: string;
	}>();
	const successMessage = settingsNoticeMessage(params[SETTINGS_NOTICE_PARAM]);
	const [isSignOutConfirmationOpen, setIsSignOutConfirmationOpen] =
		useState(false);
	const [isSigningOut, setIsSigningOut] = useState(false);
	const [signOutError, setSignOutError] = useState<string | null>(null);

	const closeSignOutConfirmation = () => {
		// Com a saída a caminho, fechar o modal esconderia o andamento.
		if (!isSigningOut) {
			setIsSignOutConfirmationOpen(false);
		}
	};

	// Sem rede a saída também vale: o aviso ao backend é de melhor esforço, e a sessão é apagada do
	// aparelho de qualquer forma. Quem leva ao login é o auth gate do layout raiz. Se a limpeza no
	// aparelho falhar, a pessoa continua na tela, com o motivo e o botão de novo disponível.
	const signOutOfApp = () => {
		setSignOutError(null);
		setIsSigningOut(true);
		signOut().catch(() => {
			setIsSigningOut(false);
			setIsSignOutConfirmationOpen(false);
			setSignOutError(SIGN_OUT_FAILED_MESSAGE);
		});
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-four py-four">
				{successMessage ? (
					<FormAlert tone="success" message={successMessage} />
				) : null}
				{signOutError ? <FormAlert message={signOutError} /> : null}
				<View className="gap-two">
					<SectionTitle title="Configurações" />
					<SettingsRow
						icon={KeyRound}
						label="Alterar Senha"
						accessibilityRole="link"
						onPress={() => router.push("/profile/change-password")}
					/>
					<SettingsRow
						icon={UserRoundCog}
						label="Alterar Meus Dados"
						accessibilityRole="link"
						onPress={() => router.push("/profile/edit-details")}
					/>
				</View>
				<View className="gap-two">
					<SectionTitle title="Informações" />
					<SettingsRow
						icon={Info}
						label="Sobre o Aplicativo"
						accessibilityRole="link"
						onPress={() => router.push("/profile/about")}
					/>
					<SettingsRow icon={Tag} label="Versão" value={appVersion()} />
				</View>
				<Button
					variant="destructive-outline"
					label="Sair"
					loading={isSigningOut}
					onPress={() => setIsSignOutConfirmationOpen(true)}
				/>
			</View>
			{/* TODO: o design não desenhou a confirmação de saída; o texto e o modal são provisórios. */}
			<ConfirmModal
				visible={isSignOutConfirmationOpen}
				title={SIGN_OUT_CONFIRMATION_TITLE}
				icon={LogOut}
				iconColor="destructive"
				primaryAction={{
					label: "Sair",
					variant: "destructive",
					loading: isSigningOut,
					onPress: signOutOfApp,
				}}
				secondaryAction={{
					label: "Cancelar",
					onPress: closeSignOutConfirmation,
				}}
				onRequestClose={closeSignOutConfirmation}
			/>
		</Screen>
	);
}
