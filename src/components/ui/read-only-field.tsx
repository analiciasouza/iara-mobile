import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { FIELD_BOX_CLASS } from "./field-shell";

type ReadOnlyFieldProps = {
	label: string;
	value: string;
	// Ícone decorativo no fim da caixa, como a corrente do plano vinculado.
	icon?: LucideIcon;
};

/**
 * Dado exibido na forma de um campo, sem edição: as telas de detalhe do design repetem o
 * formulário preenchido. É lido como um item só, "rótulo: valor".
 */
export function ReadOnlyField({
	label,
	value,
	icon: Icon,
}: ReadOnlyFieldProps) {
	return (
		<View
			accessible
			accessibilityLabel={`${label}: ${value}`}
			className="gap-one"
		>
			<Text className="font-sans-medium text-label text-text">{label}</Text>
			<View className={FIELD_BOX_CLASS.outlined}>
				<Text className="flex-1 font-sans-medium text-label text-text">
					{value}
				</Text>
				{Icon ? <Icon size={Sizes.icon} color={Colors.link} /> : null}
			</View>
		</View>
	);
}
