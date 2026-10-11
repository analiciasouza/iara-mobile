import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import Folder from "lucide-react-native/icons/folder";
import NotebookText from "lucide-react-native/icons/notebook-text";
import { Text, View } from "react-native";

import type { LessonPlanStatus } from "@/api/lesson-plans";
import { IconButton } from "@/components/ui/icon-button";
import { Colors, Sizes, TextStyles } from "@/constants/theme";

import { PlanStatusBadge } from "./plan-status-badge";

type LessonPlanCardProps = {
	title: string;
	subject: string;
	grade: string;
	status: LessonPlanStatus;
	// Os dois valores abaixo não existem na API (`TODO.md` 1.3): a tela os recebe do mock.
	progressPercent: number | null;
	fileCount: number;
	onMenuPress: () => void;
};

// O ícone acompanha a altura de linha do texto ao lado, e não o tamanho padrão de ícone.
const FILE_ICON_SIZE = TextStyles.caption.lineHeight;

function fileCountLabel(fileCount: number): string {
	return fileCount === 1 ? "1 Arquivo" : `${fileCount} Arquivos`;
}

// TODO: no design cada card tem um ícone e um círculo de cor próprios, sem origem na API e sem
// token de cor (`tokens.md`, "Cores sem token"). Até isso ser definido, todo card usa o mesmo
// ícone sobre `chip-neutral`.
/** Card de "Meus Planos de Aula": título, "disciplina • turma", menu (⋮), arquivos e status. */
export function LessonPlanCard({
	title,
	subject,
	grade,
	status,
	progressPercent,
	fileCount,
	onMenuPress,
}: LessonPlanCardProps) {
	return (
		<View className="gap-two rounded-card bg-surface-form p-three">
			<View className="flex-row items-center gap-three">
				<View
					accessible={false}
					importantForAccessibility="no"
					className="rounded-full bg-chip-neutral p-two"
				>
					<NotebookText size={Sizes.icon} color={Colors["primary-dark"]} />
				</View>
				<View className="flex-1">
					<Text
						numberOfLines={2}
						className="font-sans-medium text-label text-text"
					>
						{title}
					</Text>
					<Text className="font-sans text-input text-text-muted">
						{subject} • {grade}
					</Text>
				</View>
				<IconButton
					icon={EllipsisVertical}
					// Todo card tem o mesmo menu: o nome lido diz de qual plano é.
					accessibilityLabel={`Mais ações: ${title}`}
					onPress={onMenuPress}
				/>
			</View>
			<View className="flex-row items-center justify-between gap-two border-border border-t pt-two">
				<View className="flex-row items-center gap-one">
					<Folder size={FILE_ICON_SIZE} color={Colors["text-muted"]} />
					<Text className="font-sans text-caption text-text-muted">
						{fileCountLabel(fileCount)}
					</Text>
				</View>
				<PlanStatusBadge status={status} progressPercent={progressPercent} />
			</View>
		</View>
	);
}
