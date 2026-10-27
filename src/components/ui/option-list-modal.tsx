import Check from "lucide-react-native/icons/check";
import { FlatList, Pressable, Text, View } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { ModalCard } from "./modal-card";

export type SelectOption<Value extends string | number> = {
	label: string;
	value: Value;
};

type OptionListModalProps<Value extends string | number> = {
	visible: boolean;
	// Nome da lista para o leitor de tela: de que campo ou ação são as opções.
	label: string;
	// Título visível acima das opções, para a lista aberta por um botão e não por um campo.
	title?: string;
	options: readonly SelectOption<Value>[];
	// `null` enquanto nada foi escolhido: nenhuma opção aparece marcada.
	value: Value | null;
	onSelect: (value: Value) => void;
	// Tocar fora, botão ou gesto de voltar: fecha sem escolher nada.
	onRequestClose: () => void;
	// O que dizer quando não há opção; sem ele, a lista vazia fica em branco.
	emptyMessage?: string;
};

// TODO: o design mostra o campo fechado, mas não a lista aberta. O visual é provisório: um
// cartão centralizado, com a marca na opção escolhida.
/** Lista de opções de escolha única em um cartão sobre a tela; a escolha não fecha a lista sozinha. */
export function OptionListModal<Value extends string | number>({
	visible,
	label,
	title,
	options,
	value,
	onSelect,
	onRequestClose,
	emptyMessage,
}: OptionListModalProps<Value>) {
	return (
		<ModalCard
			visible={visible}
			onRequestClose={onRequestClose}
			onBackdropPress={onRequestClose}
		>
			<View className="shrink gap-one">
				{title ? (
					<Text
						accessibilityRole="header"
						className="font-sans-semibold text-text text-title"
					>
						{title}
					</Text>
				) : null}
				<FlatList
					accessibilityRole="radiogroup"
					accessibilityLabel={label}
					data={options}
					keyExtractor={(option) => String(option.value)}
					ListEmptyComponent={
						emptyMessage ? (
							<Text className="font-sans text-input text-text">
								{emptyMessage}
							</Text>
						) : undefined
					}
					renderItem={({ item: option }) => {
						const isSelected = option.value === value;

						return (
							<Pressable
								accessibilityRole="radio"
								accessibilityLabel={option.label}
								accessibilityState={{ checked: isSelected }}
								onPress={() => onSelect(option.value)}
								className="min-h-touch flex-row items-center gap-two"
							>
								<Text className="flex-1 font-sans text-input text-text">
									{option.label}
								</Text>
								{/* A marca é um ícone, e não só uma cor, para a seleção não depender de cor. */}
								{isSelected ? (
									<Check size={Sizes.icon} color={Colors.primary} />
								) : null}
							</Pressable>
						);
					}}
				/>
			</View>
		</ModalCard>
	);
}
