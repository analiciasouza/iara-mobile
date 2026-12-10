import type { LucideIcon } from "lucide-react-native";
import { Text, View } from "react-native";

import { Colors, type ColorToken, Sizes } from "@/constants/theme";

import { Button } from "./button";
import { ModalCard } from "./modal-card";

type PrimaryAction = {
	label: string;
	onPress: () => void;
	variant?: "primary" | "destructive";
	// Para a ação que dispara uma chamada: mostra progresso e não aceita outro toque.
	loading?: boolean;
	// Para a ação que não pode ser feita agora, como gravar sem conexão.
	disabled?: boolean;
};

type SecondaryAction = {
	label: string;
	onPress: () => void;
};

type ConfirmModalProps = {
	visible: boolean;
	title: string;
	message?: string;
	icon?: LucideIcon;
	iconColor?: ColorToken;
	primaryAction: PrimaryAction;
	secondaryAction?: SecondaryAction;
	// Botão ou gesto de voltar do Android: quem decide o que ele faz é a tela.
	onRequestClose: () => void;
};

export function ConfirmModal({
	visible,
	title,
	message,
	icon: Icon,
	iconColor = "primary-dark",
	primaryAction,
	secondaryAction,
	onRequestClose,
}: ConfirmModalProps) {
	return (
		<ModalCard visible={visible} onRequestClose={onRequestClose}>
			<View className="items-center gap-three">
				{/* TODO: o ícone do design é maior que `Sizes.icon`, mas não há token para esse
				tamanho; fica no tamanho padrão até o valor ser definido. */}
				{Icon ? <Icon size={Sizes.icon} color={Colors[iconColor]} /> : null}
				<View className="gap-one">
					<Text
						accessibilityRole="header"
						className="text-center font-sans-semibold text-text text-title"
					>
						{title}
					</Text>
					{message ? (
						<Text className="text-center font-sans text-caption text-text">
							{message}
						</Text>
					) : null}
				</View>
				<View className="gap-two self-stretch">
					{secondaryAction ? (
						<Button
							label={secondaryAction.label}
							variant="neutral"
							onPress={secondaryAction.onPress}
						/>
					) : null}
					<Button
						label={primaryAction.label}
						variant={primaryAction.variant}
						loading={primaryAction.loading}
						disabled={primaryAction.disabled}
						onPress={primaryAction.onPress}
					/>
				</View>
			</View>
		</ModalCard>
	);
}
