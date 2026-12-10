import { View } from "react-native";

import { Button } from "@/components/ui/button";
import { SectionTitle } from "@/components/ui/section-title";

import { ShortcutLink } from "./shortcut-link";

type LessonPlansIntroProps = {
	onCreatePress: () => void;
	onLessonsPress: () => void;
	onActivitiesPress: () => void;
};

// TODO: no design o botão "Criar Plano com IARA" desta tela é `primary-dark` e tem um ícone de
// brilho; o `Button` não tem essa variante nem ícone, e fica o `primary` até a usuária decidir.
/** Topo de Planos de Aula: a chamada para criar um plano e os atalhos para aulas e atividades. */
export function LessonPlansIntro({
	onCreatePress,
	onLessonsPress,
	onActivitiesPress,
}: LessonPlansIntroProps) {
	return (
		<View className="gap-three">
			<SectionTitle title="Pronto para criar seu plano de aula?" />
			<Button label="Criar Plano com IARA" onPress={onCreatePress} />
			<View className="flex-row gap-two">
				<ShortcutLink label="Minhas aulas" onPress={onLessonsPress} />
				<ShortcutLink
					label="Minhas atividades"
					tone="accent"
					onPress={onActivitiesPress}
				/>
			</View>
		</View>
	);
}
