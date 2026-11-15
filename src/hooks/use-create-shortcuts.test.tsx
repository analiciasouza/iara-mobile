import { Stack, Tabs, useLocalSearchParams, useRouter } from "expo-router";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { Pressable, Text } from "react-native";

import { useCreateShortcuts } from "./use-create-shortcuts";

// Quarta-feira, 18 de novembro de 2026, em relógio local.
const DAY = new Date(2026, 10, 18);

// O Expo Router só mostra as abas declaradas no layout.
function TabsLayout() {
	return (
		<Tabs screenOptions={{ headerShown: false }}>
			<Tabs.Screen name="(home)" />
			<Tabs.Screen name="schedule" />
			<Tabs.Screen name="lesson-plans" />
		</Tabs>
	);
}

// As pilhas das abas têm a primeira tela como âncora, como no app.
function StackLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}
const ANCHORED_STACK = {
	default: StackLayout,
	unstable_settings: { anchor: "index" },
};

function shortcutsScreen(day?: Date) {
	return function ShortcutsScreen() {
		const { openNewLesson, openNewActivity } = useCreateShortcuts(day);
		return (
			<>
				<Pressable accessibilityRole="button" onPress={openNewLesson}>
					<Text>Nova aula</Text>
				</Pressable>
				<Pressable accessibilityRole="button" onPress={openNewActivity}>
					<Text>Nova atividade</Text>
				</Pressable>
			</>
		);
	};
}

function formScreen(name: string) {
	return function FormScreen() {
		const router = useRouter();
		const { date } = useLocalSearchParams<{ date?: string }>();
		return (
			<>
				<Text>{`${name} ${date ?? "sem data"}`}</Text>
				<Pressable accessibilityRole="button" onPress={() => router.back()}>
					<Text>Voltar</Text>
				</Pressable>
			</>
		);
	};
}

function routesWith(day?: Date) {
	return {
		_layout: TabsLayout,
		"(home)/_layout": StackLayout,
		"(home)/index": () => <Text>Início</Text>,
		"schedule/_layout": StackLayout,
		"schedule/index": shortcutsScreen(day),
		"lesson-plans/_layout": ANCHORED_STACK,
		"lesson-plans/index": () => <Text>Planos de Aula</Text>,
		"lesson-plans/lessons/new": formScreen("Formulário de aula"),
		"lesson-plans/activities/new": formScreen("Formulário de atividade"),
	};
}

async function press(name: string) {
	await fireEvent.press(screen.getByRole("button", { name }));
}

describe("useCreateShortcuts", () => {
	afterEach(async () => {
		await cleanup();
		jest.useRealTimers();
	});

	it("opens the new lesson form without a date", async () => {
		const router = await renderRouter(routesWith(), {
			initialUrl: "/schedule",
		});

		await press("Nova aula");

		expect(router.getPathname()).toBe("/lesson-plans/lessons/new");
		expect(screen.getByText("Formulário de aula sem data")).toBeOnTheScreen();
	});

	it("opens the new activity form without a date", async () => {
		const router = await renderRouter(routesWith(), {
			initialUrl: "/schedule",
		});

		await press("Nova atividade");

		expect(router.getPathname()).toBe("/lesson-plans/activities/new");
		expect(
			screen.getByText("Formulário de atividade sem data"),
		).toBeOnTheScreen();
	});

	it("passes the day to the new lesson form as a local date", async () => {
		const router = await renderRouter(routesWith(DAY), {
			initialUrl: "/schedule",
		});

		await press("Nova aula");

		expect(router.getSearchParams()).toEqual({ date: "2026-11-18" });
		expect(screen.getByText("Formulário de aula 2026-11-18")).toBeOnTheScreen();
	});

	it("passes the day to the new activity form as a local date", async () => {
		const router = await renderRouter(routesWith(DAY), {
			initialUrl: "/schedule",
		});

		await press("Nova atividade");

		expect(router.getSearchParams()).toEqual({ date: "2026-11-18" });
		expect(
			screen.getByText("Formulário de atividade 2026-11-18"),
		).toBeOnTheScreen();
	});

	it("puts the first screen of Planos de Aula below the form, so back lands on it", async () => {
		const router = await renderRouter(routesWith(), {
			initialUrl: "/schedule",
		});
		await press("Nova aula");

		await press("Voltar");

		expect(router.getPathname()).toBe("/lesson-plans");
		expect(screen.getByText("Planos de Aula")).toBeOnTheScreen();
	});
});
