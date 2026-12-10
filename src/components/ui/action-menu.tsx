import type { LucideIcon } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { ModalCard } from "./modal-card";

export type ActionMenuItem = {
	label: string;
	// Decorativo: o nome da ação é o rótulo.
	icon: LucideIcon;
	onPress: () => void;
	// Ação que não pode ser feita agora, como excluir sem conexão: fica no menu, sem aceitar toque.
	disabled?: boolean;
};

type ActionMenuProps = {
	visible: boolean;
	// Diz de que item são as ações, como o título do plano de aula.
	title: string;
	items: readonly ActionMenuItem[];
	// Tocar fora, botão ou gesto de voltar: fecha sem escolher nada.
	onRequestClose: () => void;
};

// TODO: o design mostra o botão (⋮), mas não o menu aberto (`TODO.md` 2.8). O visual é
// provisório: o mesmo cartão centralizado da lista do `SelectField`.
/** Menu de ações de um item de lista, aberto pelo botão (⋮). */
export function ActionMenu({
	visible,
	title,
	items,
	onRequestClose,
}: ActionMenuProps) {
	return (
		<ModalCard
			visible={visible}
			onRequestClose={onRequestClose}
			onBackdropPress={onRequestClose}
		>
			<View className="gap-one">
				<Text
					accessibilityRole="header"
					className="font-sans-semibold text-text text-title"
				>
					{title}
				</Text>
				{items.map(({ label, icon: Icon, onPress, disabled = false }) => (
					<Pressable
						key={label}
						accessibilityRole="menuitem"
						accessibilityLabel={label}
						accessibilityState={{ disabled }}
						disabled={disabled}
						onPress={onPress}
						className="min-h-touch flex-row items-center gap-three"
					>
						<Icon size={Sizes.icon} color={Colors.text} />
						<Text className="flex-1 font-sans text-body text-text">
							{label}
						</Text>
					</Pressable>
				))}
			</View>
		</ModalCard>
	);
}
