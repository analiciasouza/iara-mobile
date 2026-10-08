import WifiOff from "lucide-react-native/icons/wifi-off";
import { Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";
import { useIosAnnouncement } from "@/hooks/use-ios-announcement";

export const OFFLINE_NOTICE_MESSAGE =
	"Você está sem conexão. O conteúdo exibido pode estar desatualizado, e criar ou editar exige conexão.";

// TODO: o design não desenhou o aviso de sem conexão. O fundo é o de `status-warning`, com o
// texto `text` sobre ele, até o aviso ser desenhado.
/** Aviso mostrado acima do conteúdo que veio do cache enquanto o aparelho está sem rede. */
export function OfflineNotice() {
	useIosAnnouncement(OFFLINE_NOTICE_MESSAGE);

	return (
		<View
			accessible
			accessibilityRole="alert"
			accessibilityLabel={OFFLINE_NOTICE_MESSAGE}
			accessibilityLiveRegion="polite"
			className="flex-row items-center gap-two rounded-card bg-status-warning p-three"
		>
			{/* Reforça o texto, que já diz tudo: o aviso não depende do ícone nem da cor. */}
			<WifiOff size={Sizes.icon} color={Colors.text} />
			<Text className="flex-1 font-sans text-label text-text">
				{OFFLINE_NOTICE_MESSAGE}
			</Text>
		</View>
	);
}
