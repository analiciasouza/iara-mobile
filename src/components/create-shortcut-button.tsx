import CalendarPlus from "lucide-react-native/icons/calendar-plus";
import ClipboardPlus from "lucide-react-native/icons/clipboard-plus";
import Plus from "lucide-react-native/icons/plus";
import { useState } from "react";

import { ActionMenu } from "@/components/ui/action-menu";
import { FloatingActionButton } from "@/components/ui/floating-action-button";
import { useCanWrite } from "@/hooks/use-can-write";

type CreateShortcutButtonProps = {
	onNewLesson: () => void;
	onNewActivity: () => void;
};

const BUTTON_LABEL = "Cadastrar";

// TODO: o design não desenhou o botão "+" nem o menu dele (decisão da usuária em 15 de novembro
// de 2026). O menu é o `ActionMenu`, o mesmo cartão centralizado do (⋮) das listas, provisório.
/**
 * Botão "+" da Agenda, fixo no canto inferior direito: abre o menu com "Nova aula" e "Nova
 * atividade". Vai como último filho de um contêiner que ocupa a tela inteira. Sem conexão, fica
 * desabilitado, como as outras ações que levam a gravar no servidor: o aviso de sem conexão da
 * tela diz o motivo.
 */
export function CreateShortcutButton({
	onNewLesson,
	onNewActivity,
}: CreateShortcutButtonProps) {
	const canWrite = useCanWrite();
	const [isMenuOpen, setIsMenuOpen] = useState(false);

	const closeMenuAnd = (action: () => void) => () => {
		setIsMenuOpen(false);
		action();
	};

	return (
		<>
			<FloatingActionButton
				icon={Plus}
				accessibilityLabel={BUTTON_LABEL}
				expanded={isMenuOpen}
				disabled={!canWrite}
				onPress={() => setIsMenuOpen(true)}
			/>
			<ActionMenu
				visible={isMenuOpen}
				title={BUTTON_LABEL}
				items={[
					{
						label: "Nova aula",
						icon: CalendarPlus,
						onPress: closeMenuAnd(onNewLesson),
						// A conexão pode cair com o menu já aberto.
						disabled: !canWrite,
					},
					{
						label: "Nova atividade",
						icon: ClipboardPlus,
						onPress: closeMenuAnd(onNewActivity),
						disabled: !canWrite,
					},
				]}
				onRequestClose={() => setIsMenuOpen(false)}
			/>
		</>
	);
}
