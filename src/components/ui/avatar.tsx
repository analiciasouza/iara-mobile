import UserRound from "lucide-react-native/icons/user-round";
import { Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

export const AVATAR_TEST_ID = "avatar";

type AvatarProps = {
	// Iniciais do nome; vazio quando o nome ainda não chegou, e aí o avatar mostra um ícone.
	initials: string;
};

// TODO: o design mostra a foto do usuário, e `GET /auth/me/` não tem foto (`TODO.md` 1.1). Até o
// backend entregá-la, o avatar mostra as iniciais do nome. O círculo `surface-teal` com texto
// `primary-dark` é provisório: o design não desenhou o avatar sem foto.
/**
 * Avatar redondo do usuário. Fica fora da árvore de acessibilidade: o nome aparece ao lado dele,
 * e lê-lo de novo pelas iniciais só repetiria a informação.
 */
export function Avatar({ initials }: AvatarProps) {
	return (
		<View
			testID={AVATAR_TEST_ID}
			accessible={false}
			accessibilityElementsHidden
			importantForAccessibility="no-hide-descendants"
			className="size-touch items-center justify-center rounded-full bg-surface-teal"
		>
			{initials ? (
				<Text className="font-sans-semibold text-label text-primary-dark">
					{initials}
				</Text>
			) : (
				<UserRound size={Sizes.icon} color={Colors["primary-dark"]} />
			)}
		</View>
	);
}
