import { Text, View } from "react-native";

import { Chip } from "@/components/ui/chip";
import { REFINED_VERSION_LABEL } from "@/lib/lesson-plan-refinement";

type LessonPlanRefinementNoteProps = {
	// `refinement_instructions` do plano: o pedido que gerou esta versão.
	instructions: string;
};

// TODO: a versão refinada não foi desenhada (`TODO.md` Fase 12 e 2.6): o bloco é provisório.
/** Diz, no detalhe, que o plano é uma versão refinada e qual foi o pedido. */
export function LessonPlanRefinementNote({
	instructions,
}: LessonPlanRefinementNoteProps) {
	return (
		<View className="gap-one rounded-card bg-surface-form p-three">
			<Chip variant="tag" label={REFINED_VERSION_LABEL} />
			<Text className="font-sans-medium text-label text-text">
				Pedido de refinamento
			</Text>
			<Text className="font-sans text-input text-text">{instructions}</Text>
		</View>
	);
}
