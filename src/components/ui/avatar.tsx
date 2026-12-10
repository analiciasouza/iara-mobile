import { Image } from "expo-image";
import UserRound from "lucide-react-native/icons/user-round";
import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

export const AVATAR_TEST_ID = "avatar";

type AvatarProps = {
	// Iniciais do nome; vazio quando o nome ainda não chegou, e aí o avatar mostra um ícone.
	initials: string;
	// URL absoluta da foto (`photo` de `GET /auth/me/`); `null` quando o usuário não tem foto.
	photoUrl?: string | null;
};

// TODO: o círculo `surface-teal` com texto `primary-dark` das iniciais é provisório: o design só
// mostra o avatar com foto, e não desenhou o usuário sem foto nem a foto que não carregou.
/**
 * Avatar redondo do usuário: a foto, ou as iniciais quando não há foto ou ela não carrega. Fica
 * fora da árvore de acessibilidade: o nome aparece ao lado dele, e lê-lo de novo só repetiria a
 * informação.
 */
export function Avatar({ initials, photoUrl = null }: AvatarProps) {
	// Guarda a URL que falhou, e não um sim/não: quando a foto muda, a nova é tentada.
	const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);
	const showsPhoto = photoUrl !== null && failedPhotoUrl !== photoUrl;

	return (
		<View
			testID={AVATAR_TEST_ID}
			accessible={false}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			className="size-touch items-center justify-center overflow-hidden rounded-full bg-surface-teal"
		>
			{showsPhoto ? (
				<Image
					source={photoUrl}
					contentFit="cover"
					// O `expo-image` não recebe `className`: o preenchimento vai por `style`.
					style={StyleSheet.absoluteFill}
					accessible={false}
					onError={() => setFailedPhotoUrl(photoUrl)}
				/>
			) : initials ? (
				<Text className="font-sans-semibold text-label text-primary-dark">
					{initials}
				</Text>
			) : (
				<UserRound size={Sizes.icon} color={Colors["primary-dark"]} />
			)}
		</View>
	);
}
