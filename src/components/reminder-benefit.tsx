import type { ComponentType } from "react";
import { Text, View } from "react-native";

import { Colors, TextStyles } from "@/constants/theme";

// Aceita os ícones do Lucide e os desenhados no projeto, como `CalendarPen`.
type BenefitIcon = ComponentType<{ size?: number; color?: string }>;

type ReminderBenefitProps = {
	icon: BenefitIcon;
	title: string;
	description: string;
};

// O ícone acompanha a altura de linha do título, e não o tamanho padrão de ícone, que ficaria
// grande demais para o quadro.
const ICON_SIZE = TextStyles.label.lineHeight;

/** Cartão de um benefício em "Ativar lembretes": ícone decorativo, título e descrição. */
export function ReminderBenefit({
	icon: Icon,
	title,
	description,
}: ReminderBenefitProps) {
	return (
		// Lido como um item só: título e descrição juntos.
		<View
			accessible
			accessibilityLabel={`${title}. ${description}`}
			className="flex-row gap-three rounded-card bg-surface-form p-three"
		>
			<View className="size-five items-center justify-center rounded-field bg-surface-teal">
				<Icon size={ICON_SIZE} color={Colors["primary-dark"]} />
			</View>
			<View className="flex-1 gap-half">
				<Text className="font-sans-semibold text-label text-primary-dark">
					{title}
				</Text>
				<Text className="font-sans text-caption text-text-muted">
					{description}
				</Text>
			</View>
		</View>
	);
}
