import EllipsisVertical from "lucide-react-native/icons/ellipsis-vertical";
import NotebookText from "lucide-react-native/icons/notebook-text";
import { Pressable, Text, View } from "react-native";

import type { LessonPlanStatus } from "@/api/lesson-plans";
import { IconButton } from "@/components/ui/icon-button";
import { Colors, Sizes } from "@/constants/theme";

import { PlanStatusBadge, planStatusText } from "./plan-status-badge";

type LessonPlanCardProps = {
	title: string;
	subject: string;
	grade: string;
	status: LessonPlanStatus;
	// Não existe na API: é o percentual fixo por status de `src/lib/lesson-plan-progress.ts`.
	progressPercent: number | null;
	// Toque no card: abre o plano.
	onPress: () => void;
	onMenuPress: () => void;
};

// TODO: no design cada card tem um ícone e um círculo de cor próprios, sem origem na API e sem
// token de cor (`tokens.md`, "Cores sem token"). Até isso ser definido, todo card usa o mesmo
// ícone sobre `chip-neutral`.
/**
 * Card de "Meus Planos de Aula": título, "disciplina • turma", menu (⋮) e status. Tocar no card
 * abre o plano; o ⋮ abre o menu. A quantidade de arquivos do design ficou fora do MVP: plano de
 * aula não tem arquivos.
 */
export function LessonPlanCard({
	title,
	subject,
	grade,
	status,
	progressPercent,
	onPress,
	onMenuPress,
}: LessonPlanCardProps) {
	const spokenParts = [
		title,
		subject,
		grade,
		planStatusText(status, progressPercent),
	];

	return (
		// O ⋮ fica fora do `Pressable` do card, por cima dele: no iOS, um elemento acessível esconde
		// os filhos do leitor de tela, e o menu deixaria de ser alcançável.
		<View>
			<Pressable
				accessibilityRole="link"
				// O card inteiro é um controle só: o nome reúne o que está escrito nele.
				accessibilityLabel={spokenParts.join(", ")}
				onPress={onPress}
				className="gap-two rounded-card bg-surface-form p-three"
			>
				<View className="min-h-touch flex-row items-center gap-three">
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
					{/* Reserva o lugar do ⋮, que fica por cima do card, para o texto não passar por baixo. */}
					<View className="w-touch" />
				</View>
				<View className="flex-row items-center justify-end border-border border-t pt-two">
					<PlanStatusBadge status={status} progressPercent={progressPercent} />
				</View>
			</Pressable>
			<View className="absolute top-three right-three">
				<IconButton
					icon={EllipsisVertical}
					// Todo card tem o mesmo menu: o nome lido diz de qual plano é.
					accessibilityLabel={`Mais ações: ${title}`}
					onPress={onMenuPress}
				/>
			</View>
		</View>
	);
}
