import type { LucideIcon } from "lucide-react-native";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

type ActionRowProps = {
	icon: LucideIcon;
	label: string;
	onPress: () => void;
	// `link` leva a outra tela; `button` age na própria tela, como abrir um aviso.
	accessibilityRole: "link" | "button";
	value?: never;
};

type ValueRowProps = {
	icon: LucideIcon;
	label: string;
	// Dado só de leitura à direita, como a versão do app.
	value: string;
	onPress?: never;
	accessibilityRole?: never;
};

type SettingsRowProps = ActionRowProps | ValueRowProps;

const ROW_CLASS =
	"min-h-touch flex-row items-center gap-three border-border border-b py-two";

/** Linha de Configurações: ícone, rótulo e, à direita, a seta da ação ou um valor. */
export function SettingsRow(props: SettingsRowProps) {
	const { icon: Icon, label } = props;
	const leading = (
		<>
			<Icon size={Sizes.icon} color={Colors.text} />
			<Text className="flex-1 font-sans text-label text-text">{label}</Text>
		</>
	);

	if (props.value !== undefined) {
		return (
			<View
				accessible
				accessibilityLabel={`${label}: ${props.value}`}
				className={ROW_CLASS}
			>
				{leading}
				<Text className="font-sans text-label text-text-muted">
					{props.value}
				</Text>
			</View>
		);
	}

	return (
		<Pressable
			accessibilityRole={props.accessibilityRole}
			accessibilityLabel={label}
			onPress={props.onPress}
			className={ROW_CLASS}
		>
			{leading}
			<ChevronRight size={Sizes.icon} color={Colors.text} />
		</Pressable>
	);
}
