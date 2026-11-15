import { type Href, useRouter } from "expo-router";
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
	// Endereço da primeira tela da aba, para onde a pilha volta quando a aba é tocada de novo.
	firstScreen: Href;
	label: string;
	Icon: LucideIcon;
};

// A ordem desta lista é a ordem das abas na tela, independentemente da ordem em que o
// Expo Router descobre os arquivos de rota.
const TABS: readonly TabDefinition[] = [
	{ routeName: "(home)", firstScreen: "/", label: "Início", Icon: House },
	{
		routeName: "lesson-plans",
		firstScreen: "/lesson-plans",
		label: "Planos de Aula",
		Icon: NotebookText,
	},
	{
		routeName: "schedule",
		firstScreen: "/schedule",
		label: "Agenda",
		Icon: CalendarDays,
	},
	{
		routeName: "wellbeing",
		firstScreen: "/wellbeing",
		label: "Bem-Estar",
		Icon: Sprout,
	},
	{
		routeName: "profile",
		firstScreen: "/profile",
		label: "Perfil",
		Icon: UserRound,
	},
];

/** Rotas das abas, na ordem da barra: o layout das abas declara uma tela para cada uma. */
export const TAB_ROUTE_NAMES = TABS.map(({ routeName }) => routeName);

type TabBarProps = Pick<
	BottomTabBarProps,
	"state" | "emitter" | "navigateToTab"
>;

export function TabBar({ state, emitter, navigateToTab }: TabBarProps) {
	const router = useRouter();
	const { bottom: bottomInset } = useSafeAreaInsets();
	const focusedRouteKey = state.routes[state.index].key;

	return (
		<View
			className="border-border border-t bg-background"
			style={{ paddingBottom: bottomInset }}
		>
			<View accessibilityRole="tablist" className="h-tab-bar flex-row">
				{TABS.map(({ routeName, firstScreen, label, Icon }) => {
					const route = state.routes.find(({ name }) => name === routeName);
					if (!route) {
						return null;
					}

					const isSelected = route.key === focusedRouteKey;

					// O `tabPress` é emitido mesmo na aba já ativa, e quem o ouve pode cancelar o toque.
					const selectTab = () => {
						const tabPress = emitter.emit({
							type: "tabPress",
							target: route.key,
							canPreventDefault: true,
						});
						if (tabPress.defaultPrevented) {
							return;
						}
						if (!isSelected) {
							navigateToTab(route.key);
							return;
						}
						// Na aba já ativa, a pilha volta à primeira tela. A pilha do Expo Router também
						// ouve o `tabPress`, mas só volta quando há tela por baixo: aberta a partir de
						// outra aba, a tela entra sozinha na pilha, sem a primeira. O `dismissTo` fecha
						// as telas até a primeira ou, se ela não está na pilha, troca a tela por ela.
						router.dismissTo(firstScreen);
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
