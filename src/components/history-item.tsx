import Eye from "lucide-react-native/icons/eye";
import Trash from "lucide-react-native/icons/trash";
import { Text, View } from "react-native";

import { IconButton } from "@/components/ui/icon-button";
import { localShortDate, toLocal } from "@/lib/dates";

type HistoryItemProps = {
	title: string;
	// Tipo do item, como "Plano de aula".
	typeLabel: string;
	// Instante UTC da API: o item mostra a data no fuso local, por `src/lib/dates.ts`.
	createdAt: string;
	onViewPress: () => void;
	onDeletePress: () => void;
	// Excluir grava no servidor: sem conexão, a lixeira fica desabilitada.
	isDeleteDisabled?: boolean;
};

// TODO: a lixeira do design é `destructive` sobre `surface-mint`, par abaixo de 3:1 para ícone
// (`TODO.md` 2.17); a cor segue o design até a revisão de contraste.
/** Card do Histórico de Meu Perfil: título, tipo, data de criação, olho e lixeira. */
export function HistoryItem({
	title,
	typeLabel,
	createdAt,
	onViewPress,
	onDeletePress,
	isDeleteDisabled = false,
}: HistoryItemProps) {
	const creationDate = `Data de criação: ${localShortDate(toLocal(createdAt))}`;

	return (
		<View className="gap-two rounded-card bg-surface-mint p-three">
			<View className="flex-row items-center gap-one">
				<View className="flex-1 gap-half">
					<Text className="font-sans-semibold text-label text-text">
						{title}
					</Text>
					<Text className="font-sans text-caption text-text">{typeLabel}</Text>
				</View>
				<IconButton
					icon={Eye}
					// Todo card tem as mesmas ações: o nome lido diz de qual item são.
					accessibilityLabel={`Ver: ${title}`}
					color="primary-dark"
					onPress={onViewPress}
				/>
				<IconButton
					icon={Trash}
					accessibilityLabel={`Excluir: ${title}`}
					color="destructive"
					disabled={isDeleteDisabled}
					onPress={onDeletePress}
				/>
			</View>
			<Text className="border-border border-t pt-two font-sans text-caption text-text">
				{creationDate}
			</Text>
		</View>
	);
}
