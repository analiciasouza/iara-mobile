import { Stack, Tabs, useNavigation } from "expo-router";
import type { ParamListBase } from "expo-router/react-navigation";
import type { BottomTabNavigationProp } from "expo-router/tabs";
import {
	act,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { useEffect } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { TAB_ROUTE_NAMES, TAB_SCREEN_OPTIONS, TabBar } from "./tab-bar";

const TAB_LABELS = [
	"Início",
	"Planos de Aula",
	"Agenda",
	"Bem-Estar",
	"Perfil",
];
const BOTTOM_INSET = 34;
const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: BOTTOM_INSET },
};

function TabsLayout() {
	return (
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<Tabs
				screenOptions={TAB_SCREEN_OPTIONS}
				tabBar={({ state, emitter, navigateToTab }) => (
					<TabBar
						state={state}
						emitter={emitter}
						navigateToTab={navigateToTab}
					/>
				)}
			>
				{TAB_ROUTE_NAMES.map((name) => (
					<Tabs.Screen key={name} name={name} />
				))}
			</Tabs>
		</SafeAreaProvider>
	);
}

// O Início é uma pilha no grupo `(home)`, como no app: a aba se chama `(home)`, e não `index`.
function HomeStackLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}

function screenNamed(name: string) {
	return function NamedScreen() {
		return <Text>{`Tela ${name}`}</Text>;
	};
}

type TabPressListener = (tabPress: { preventDefault: () => void }) => void;

function screenListeningToTabPress(name: string, onTabPress: TabPressListener) {
	return function ListeningScreen() {
		const navigation = useNavigation<BottomTabNavigationProp<ParamListBase>>();
		useEffect(
			() => navigation.addListener("tabPress", onTabPress),
			[navigation],
		);
		return <Text>{`Tela ${name}`}</Text>;
	};
}

// A pilha do Início ouve o toque na própria aba, como a pilha nativa faz para voltar à primeira tela.
function homeStackListeningToTabPress(onTabPress: TabPressListener) {
	return function ListeningHomeStack() {
		const navigation = useNavigation<BottomTabNavigationProp<ParamListBase>>();
		useEffect(
			() => navigation.addListener("tabPress", onTabPress),
			[navigation],
		);
		return <HomeStackLayout />;
	};
}

const ROUTES_BUT_LESSON_PLANS = {
	_layout: TabsLayout,
	"(home)/_layout": HomeStackLayout,
	"(home)/index": screenNamed("Início"),
	schedule: screenNamed("Agenda"),
	wellbeing: screenNamed("Bem-Estar"),
	profile: screenNamed("Perfil"),
};

const FIVE_TAB_ROUTES = {
	...ROUTES_BUT_LESSON_PLANS,
	"lesson-plans": screenNamed("Planos de Aula"),
};

// Planos de Aula com a própria pilha, como no app: a lista por baixo e uma tela de segundo nível.
const ROUTES_WITH_LESSON_PLANS_STACK = {
	...ROUTES_BUT_LESSON_PLANS,
	"lesson-plans/_layout": {
		default: HomeStackLayout,
		unstable_settings: { anchor: "index" },
	},
	"lesson-plans/index": screenNamed("Planos de Aula"),
	"lesson-plans/new": screenNamed("Criar plano"),
};

// A pilha da aba deixada só volta à tela inicial quando a troca de aba termina de animar, e os
// relógios do Jest são falsos neste projeto.
async function finishTabTransition() {
	await act(async () => {
		jest.runOnlyPendingTimers();
	});
}

function tabLabels() {
	return screen.getAllByRole("tab").map((tab) => tab.props.accessibilityLabel);
}

function selectedTabLabels() {
	return screen
		.getAllByRole("tab", { selected: true })
		.map((tab) => tab.props.accessibilityLabel);
}

describe("TabBar", () => {
	it("shows the five tabs in the order of the design, each with its name as the accessible label", async () => {
		await renderRouter(FIVE_TAB_ROUTES);

		expect(tabLabels()).toEqual(TAB_LABELS);
	});

	it("keeps the design order even when the routes are discovered in another order", async () => {
		await renderRouter({
			_layout: TabsLayout,
			profile: screenNamed("Perfil"),
			wellbeing: screenNamed("Bem-Estar"),
			schedule: screenNamed("Agenda"),
			"lesson-plans": screenNamed("Planos de Aula"),
			"(home)/_layout": HomeStackLayout,
			"(home)/index": screenNamed("Início"),
		});

		expect(tabLabels()).toEqual(TAB_LABELS);
	});

	it("marks only the tab of the open screen as selected", async () => {
		await renderRouter(FIVE_TAB_ROUTES, { initialUrl: "/schedule" });

		expect(selectedTabLabels()).toEqual(["Agenda"]);
	});

	it("opens the screen of the pressed tab and moves the selected state to it", async () => {
		const router = await renderRouter(FIVE_TAB_ROUTES);

		await fireEvent.press(screen.getByRole("tab", { name: "Bem-Estar" }));

		expect(screen.getByText("Tela Bem-Estar")).toBeOnTheScreen();
		expect(router.getPathname()).toBe("/wellbeing");
		expect(selectedTabLabels()).toEqual(["Bem-Estar"]);
	});

	it("tells the open screen when its own tab is pressed again, and stays on it", async () => {
		const onTabPress = jest.fn();
		const router = await renderRouter({
			...FIVE_TAB_ROUTES,
			"(home)/_layout": homeStackListeningToTabPress(onTabPress),
			"(home)/index": screenNamed("Início"),
		});

		await fireEvent.press(screen.getByRole("tab", { name: "Início" }));

		expect(onTabPress).toHaveBeenCalledTimes(1);
		expect(router.getPathname()).toBe("/");
		expect(selectedTabLabels()).toEqual(["Início"]);
	});

	it("opens the first screen of a tab pressed from another tab, even with a second level screen open there", async () => {
		const router = await renderRouter(ROUTES_WITH_LESSON_PLANS_STACK, {
			initialUrl: "/lesson-plans/new",
		});
		expect(screen.getByText("Tela Criar plano")).toBeOnTheScreen();
		await fireEvent.press(screen.getByRole("tab", { name: "Início" }));

		await finishTabTransition();
		await fireEvent.press(screen.getByRole("tab", { name: "Planos de Aula" }));

		expect(screen.getByText("Tela Planos de Aula")).toBeOnTheScreen();
		expect(router.getPathname()).toBe("/lesson-plans");
		expect(selectedTabLabels()).toEqual(["Planos de Aula"]);
	});

	it("does not leave the screen when the pressed tab cancels the press", async () => {
		// A tela só registra o ouvinte depois de montada: por isso o teste abre o Perfil
		// antes e volta ao Início.
		const router = await renderRouter({
			...FIVE_TAB_ROUTES,
			profile: screenListeningToTabPress("Perfil", (tabPress) =>
				tabPress.preventDefault(),
			),
		});
		await fireEvent.press(screen.getByRole("tab", { name: "Perfil" }));
		await fireEvent.press(screen.getByRole("tab", { name: "Início" }));

		await fireEvent.press(screen.getByRole("tab", { name: "Perfil" }));

		expect(router.getPathname()).toBe("/");
		expect(selectedTabLabels()).toEqual(["Início"]);
	});

	it("shows no tab for a route that is not one of the five", async () => {
		await renderRouter({
			...FIVE_TAB_ROUTES,
			"enable-reminders": screenNamed("Ativar lembretes"),
		});

		expect(tabLabels()).toEqual(TAB_LABELS);
	});

	it("shows only the tabs whose route exists", async () => {
		await renderRouter({
			_layout: TabsLayout,
			"(home)/_layout": HomeStackLayout,
			"(home)/index": screenNamed("Início"),
			schedule: screenNamed("Agenda"),
		});

		expect(tabLabels()).toEqual(["Início", "Agenda"]);
	});

	it("separates the bar from the screen with a thin top line in the border color", async () => {
		await renderRouter(FIVE_TAB_ROUTES);

		const bar = screen.getAllByRole("tab")[0].parent?.parent;
		const barClasses = String(bar?.props.className).split(" ");

		expect(barClasses).toEqual(
			expect.arrayContaining(["border-t", "border-border"]),
		);
	});

	it("leaves the bottom safe area of the device free below the tabs", async () => {
		await renderRouter(FIVE_TAB_ROUTES);

		const tabList = screen.getAllByRole("tab")[0].parent;
		const bar = tabList?.parent;

		expect(StyleSheet.flatten(bar?.props.style)).toMatchObject({
			paddingBottom: BOTTOM_INSET,
		});
	});
});
