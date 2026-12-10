import Bell from "lucide-react-native/icons/bell";
import type { ReactNode } from "react";
import { Text, View } from "react-native";

import { CurvedHeader } from "@/components/curved-header";
import { Avatar } from "@/components/ui/avatar";
import { IconButton } from "@/components/ui/icon-button";

type HomeHeaderProps = {
	// Vazio enquanto o usuário não chegou: a saudação fica sem o nome.
	firstName: string;
	initials: string;
	// URL da foto do usuário; `null` sem foto, e o avatar mostra as iniciais.
	photoUrl: string | null;
	onNotificationsPress: () => void;
	// O bloco de "Atividade do dia", com os contadores ou o estado deles.
	children: ReactNode;
};

export const DAILY_ACTIVITY_TITLE = "Atividade do dia";

function greetingOf(firstName: string): string {
	return firstName ? `Olá, ${firstName}!` : "Olá!";
}

// TODO: no design os contadores ficam sobre a curva do cabeçalho, metade dentro e metade fora; aqui
// ficam inteiros dentro da parte verde, porque o `CurvedHeader` não tem como sobrepor conteúdo à
// curva.
/**
 * Cabeçalho do Início: avatar, saudação, sino e o bloco "Atividade do dia". Sem o e-mail abaixo
 * da saudação, que o design mostra: ficou de fora por decisão tomada na Fase 9.
 */
export function HomeHeader({
	firstName,
	initials,
	photoUrl,
	onNotificationsPress,
	children,
}: HomeHeaderProps) {
	return (
		<CurvedHeader>
			<View className="gap-three pb-two">
				<View className="flex-row items-center gap-three">
					<Avatar initials={initials} photoUrl={photoUrl} />
					<Text
						accessibilityRole="header"
						className="flex-1 font-sans-semibold text-on-primary text-title"
					>
						{greetingOf(firstName)}
					</Text>
					<IconButton
						icon={Bell}
						accessibilityLabel="Notificações"
						color="on-primary"
						onPress={onNotificationsPress}
					/>
				</View>
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-body text-on-primary"
				>
					{DAILY_ACTIVITY_TITLE}
				</Text>
				{children}
			</View>
		</CurvedHeader>
	);
}
