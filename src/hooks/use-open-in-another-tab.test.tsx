import { Stack, Tabs, useRouter } from "expo-router";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { Pressable, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useOpenInAnotherTab } from "./use-open-in-another-tab";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function TabsLayout() {
	return (
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<Tabs screenOptions={{ headerShown: false }}>
				<Tabs.Screen name="(home)" />
				<Tabs.Screen name="lesson-plans" />
			</Tabs>
		</SafeAreaProvider>
	);
}

function StackLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}

// A aba de destino declara a lista como âncora, como os layouts das abas do app.
const LESSON_PLANS_LAYOUT = {
	default: StackLayout,
	unstable_settings: { anchor: "index" },
};

function HomeScreen() {
	const openInAnotherTab = useOpenInAnotherTab();
	return (
		<Pressable
			accessibilityRole="button"
			onPress={() => openInAnotherTab("/lesson-plans/new")}
		>
			<Text>Criar plano</Text>
		</Pressable>
	);
}

function ScreenWithBack({ name }: { name: string }) {
	const router = useRouter();
	return (
		<>
			<Text>{`Tela ${name}`}</Text>
			<Pressable accessibilityRole="button" onPress={() => router.back()}>
				<Text>Voltar</Text>
			</Pressable>
		</>
	);
}

// As rotas de mentira usam caminhos que existem no app: com as rotas tipadas, o roteador só
// aceita esses.
const ROUTES = {
	_layout: TabsLayout,
	"(home)/_layout": StackLayout,
	"(home)/index": HomeScreen,
	"lesson-plans/_layout": LESSON_PLANS_LAYOUT,
	"lesson-plans/index": () => <ScreenWithBack name="Planos de Aula" />,
	"lesson-plans/new": () => <ScreenWithBack name="Criar plano" />,
};

describe("useOpenInAnotherTab", () => {
	afterEach(async () => {
		await cleanup();
	});

	it("opens the screen in the other tab", async () => {
		const router = await renderRouter(ROUTES);

		await fireEvent.press(screen.getByRole("button", { name: "Criar plano" }));

		expect(router.getPathname()).toBe("/lesson-plans/new");
		expect(screen.getByText("Tela Criar plano")).toBeOnTheScreen();
	});

	it("goes back to the first screen of that tab, not to the tab it came from", async () => {
		const router = await renderRouter(ROUTES);
		await fireEvent.press(screen.getByRole("button", { name: "Criar plano" }));

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/lesson-plans");
		expect(screen.getByText("Tela Planos de Aula")).toBeOnTheScreen();
	});
});
