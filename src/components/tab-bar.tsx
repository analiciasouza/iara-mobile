import type { BottomTabBarProps } from "expo-router/tabs";
import type { LucideIcon } from "lucide-react-native";
// Um arquivo por ícone: o Metro não elimina o que não é usado, e o import pela raiz do
// pacote levaria todos os ícones do Lucide para o bundle.
import CalendarDays from "lucide-react-native/icons/calendar-days";
import House from "lucide-react-native/icons/house";
import NotebookText from "lucide-react-native/icons/notebook-text";
import Sprout from "lucide-react-native/icons/sprout";
import UserRound from "lucide-react-native/icons/user-round";
import { Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Colors, Sizes } from "@/constants/theme";

type TabDefinition = {
	routeName: string;
	label: string;
	Icon: LucideIcon;
};

// A ordem desta lista é a ordem das abas na tela, independentemente da ordem em que o
// Expo Router descobre os arquivos de rota.
const TABS: readonly TabDefinition[] = [
	{ routeName: "(home)", label: "Início", Icon: House },
	{ routeName: "lesson-plans", label: "Planos de Aula", Icon: NotebookText },
	{ routeName: "schedule", label: "Agenda", Icon: CalendarDays },
	{ routeName: "wellbeing", label: "Bem-Estar", Icon: Sprout },
	{ routeName: "profile", label: "Perfil", Icon: UserRound },
];

/** Rotas das abas, na ordem da barra: o layout das abas declara uma tela para cada uma. */
export const TAB_ROUTE_NAMES = TABS.map(({ routeName }) => routeName);

/**
 * Opções das telas das abas. O `popToTopOnBlur` volta a pilha da aba à tela inicial quando a
 * pessoa sai dela: assim o ícone de uma aba sempre abre a tela inicial, mesmo que outra aba
 * tenha aberto ali uma tela de segundo nível. A barra não tem como fazer isso sozinha: o
 * `navigateToTab` só troca de aba, e a pilha da aba de destino não é alcançável daqui.
 */
export const TAB_SCREEN_OPTIONS = {
	headerShown: false,
	popToTopOnBlur: true,
} as const;

type TabBarProps = Pick<
	BottomTabBarProps,
	"state" | "emitter" | "navigateToTab"
>;

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
	const { bottom: bottomInset } = useSafeAreaInsets();
	const focusedRouteKey = state.routes[state.index].key;

	return (
		<View
			className="border-border border-t bg-background"
			style={{ paddingBottom: bottomInset }}
		>
			<View accessibilityRole="tablist" className="h-tab-bar flex-row">
				{TABS.map(({ routeName, label, Icon }) => {
					const route = state.routes.find(({ name }) => name === routeName);
					if (!route) {
						return null;
					}

					const isSelected = route.key === focusedRouteKey;

					// O evento `tabPress` é emitido mesmo na aba já ativa: é por ele que a pilha da
					// aba volta para a primeira tela quando o usuário toca de novo na aba.
					const selectTab = () => {
						const tabPress = emitter.emit({
							type: "tabPress",
							target: route.key,
							canPreventDefault: true,
						});
						if (!isSelected && !tabPress.defaultPrevented) {
							navigateToTab(route.key);
						}
					};

					return (
						<Pressable
							key={route.key}
							accessibilityRole="tab"
							accessibilityLabel={label}
							accessibilityState={{ selected: isSelected }}
							onPress={selectTab}
							className="h-tab-bar min-w-touch flex-1 items-center justify-center"
						>
							<View
								className={
									isSelected
										? "size-tab-indicator items-center justify-center rounded-full bg-accent"
										: "size-tab-indicator items-center justify-center rounded-full"
								}
							>
								<Icon
									size={Sizes.icon}
									color={isSelected ? Colors["on-primary"] : Colors.text}
								/>
							</View>
						</Pressable>
					);
				})}
			</View>
		</View>
	);
}
