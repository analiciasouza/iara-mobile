import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import NotebookText from "lucide-react-native/icons/notebook-text";
import { Text, View } from "react-native";

import type { LessonPlanStatus } from "@/api/lesson-plans";
import { Chip } from "@/components/ui/chip";
import { IconButton } from "@/components/ui/icon-button";
import { Colors, Sizes } from "@/constants/theme";
import { REFINED_VERSION_LABEL } from "@/lib/lesson-plan-refinement";

import { PlanStatusBadge } from "./plan-status-badge";

type LessonPlanCardProps = {
	title: string;
	subject: string;
	grade: string;
	status: LessonPlanStatus;
	// Não existe na API: é o percentual fixo por status de `src/lib/lesson-plan-progress.ts`.
	progressPercent: number | null;
	// O plano e a versão refinada dele têm o mesmo título: é a etiqueta que os separa na lista.
	isRefined?: boolean;
	onMenuPress: () => void;
};

// TODO: no design cada card tem um ícone e um círculo de cor próprios, sem origem na API e sem
// token de cor (`tokens.md`, "Cores sem token"). Até isso ser definido, todo card usa o mesmo
// ícone sobre `chip-neutral`.
/**
 * Card de "Meus Planos de Aula": título, "disciplina • turma", menu (⋮) e status. A quantidade de
 * arquivos do design ficou fora do MVP: plano de aula não tem arquivos.
 */
export function LessonPlanCard({
	title,
	subject,
	grade,
	status,
	progressPercent,
	isRefined = false,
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
					accessibilityLabel={
						isRefined
							? `Mais ações: ${title}, ${REFINED_VERSION_LABEL}`
							: `Mais ações: ${title}`
					}
					onPress={onMenuPress}
				/>
			</View>
			<View className="flex-row flex-wrap items-center justify-end gap-two border-border border-t pt-two">
				{isRefined ? (
					<Chip variant="tag" label={REFINED_VERSION_LABEL} />
				) : null}
				<PlanStatusBadge status={status} progressPercent={progressPercent} />
			</View>
		</View>
	);
}
