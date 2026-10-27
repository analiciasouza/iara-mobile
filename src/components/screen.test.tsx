import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";
import { Stack, Tabs } from "expo-router";
import { renderRouter } from "expo-router/testing-library";
import type { ReactElement } from "react";
import { DeviceEventEmitter, StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { CurvedHeader } from "./curved-header";
import { Screen } from "./screen";
import { TabBar } from "./tab-bar";

const TOP_INSET = 47;
const BOTTOM_INSET = 34;
const DEVICE_HEIGHT = 844;
const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: DEVICE_HEIGHT },
	insets: { top: TOP_INSET, left: 0, right: 0, bottom: BOTTOM_INSET },
};
const SCROLL_VIEW_HOST = "RCTScrollView";
const SAFE_AREA_PROVIDER_HOST = "RNCSafeAreaProvider";

type HostElement = ReturnType<typeof screen.getByText>;

function renderOnDevice(element: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function ancestorsOf(element: HostElement) {
	const ancestors: HostElement[] = [];
	for (let node = element.parent; node; node = node.parent) {
		ancestors.push(node);
	}
	return ancestors;
}

function scrollViewAround(element: HostElement) {
	return ancestorsOf(element).find(({ type }) => type === SCROLL_VIEW_HOST);
}

function styleOf(element: HostElement | null | undefined) {
	return StyleSheet.flatten(element?.props.style);
}

// A moldura é o elemento mais externo do componente: nestes testes, o filho direto do
// provedor de área segura.
function frameOf(element: HostElement) {
	return ancestorsOf(element).find(
		({ parent }) => parent?.type === SAFE_AREA_PROVIDER_HOST,
	);
}

describe("Screen", () => {
	it("shows the header above the content", async () => {
		await renderOnDevice(
			<Screen header={<CurvedHeader title="Minhas Aulas" />}>
				<Text>Aula de História</Text>
			</Screen>,
		);

		const header = screen.getByRole("header", { name: "Minhas Aulas" });
		const content = screen.getByText("Aula de História");
		const frame = frameOf(content);
		const frameText = JSON.stringify(frame);

		expect(ancestorsOf(header)).toContain(frame);
		expect(frameText.indexOf("Minhas Aulas")).toBeLessThan(
			frameText.indexOf("Aula de História"),
		);
	});

	it("scrolls the content by default", async () => {
		await renderOnDevice(
			<Screen>
				<Text>Aula de História</Text>
			</Screen>,
		);

		expect(
			scrollViewAround(screen.getByText("Aula de História")),
		).toBeDefined();
	});

	it("keeps the header out of the scrolling area", async () => {
		await renderOnDevice(
			<Screen header={<CurvedHeader title="Minhas Aulas" />}>
				<Text>Aula de História</Text>
			</Screen>,
		);

		expect(
			scrollViewAround(screen.getByRole("header", { name: "Minhas Aulas" })),
		).toBeUndefined();
	});

	it("does not scroll the content when scrolling is turned off", async () => {
		await renderOnDevice(
			<Screen scrollable={false}>
				<Text>Aula de História</Text>
			</Screen>,
		);

		expect(
			scrollViewAround(screen.getByText("Aula de História")),
		).toBeUndefined();
	});

	it("lets a press reach a button while the keyboard is open", async () => {
		await renderOnDevice(
			<Screen>
				<Text>Aula de História</Text>
			</Screen>,
		);

		expect(scrollViewAround(screen.getByText("Aula de História"))).toHaveProp(
			"keyboardShouldPersistTaps",
			"handled",
		);
	});

	it("reserves the top safe area itself when there is no header", async () => {
		await renderOnDevice(
			<Screen>
				<Text>Entrar</Text>
			</Screen>,
		);

		expect(styleOf(frameOf(screen.getByText("Entrar")))).toMatchObject({
			paddingTop: TOP_INSET,
		});
	});

	it("leaves the top safe area to the header when there is one", async () => {
		await renderOnDevice(
			<Screen header={<CurvedHeader title="Minhas Aulas" />}>
				<Text>Aula de História</Text>
			</Screen>,
		);

		expect(
			styleOf(frameOf(screen.getByText("Aula de História"))),
		).toMatchObject({ paddingTop: 0 });
	});

	it.each([
		{ mode: "scrolling", scrollable: true },
		{ mode: "fixed", scrollable: false },
	])(
		"keeps the $mode content above the bottom safe area when there is no tab bar",
		async ({ scrollable }) => {
			await renderOnDevice(
				<Screen scrollable={scrollable}>
					<Text>Entrar</Text>
				</Screen>,
			);

			expect(styleOf(screen.getByText("Entrar").parent)).toMatchObject({
				paddingBottom: BOTTOM_INSET,
			});
		},
	);

	it("does not reserve the bottom safe area again above the tab bar, which already does it", async () => {
		function TabsLayout() {
			return (
				<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
					<Tabs
						screenOptions={{ headerShown: false }}
						tabBar={({ state, emitter, navigateToTab }) => (
							<TabBar
								state={state}
								emitter={emitter}
								navigateToTab={navigateToTab}
							/>
						)}
					>
						<Tabs.Screen name="(home)" />
					</Tabs>
				</SafeAreaProvider>
			);
		}
		function HomeScreen() {
			return (
				<Screen>
					<Text>Última aula da lista</Text>
				</Screen>
			);
		}

		// Como no app: o Início é a primeira tela da pilha da aba `(home)`.
		function HomeStackLayout() {
			return <Stack screenOptions={{ headerShown: false }} />;
		}

		await renderRouter({
			_layout: TabsLayout,
			"(home)/_layout": HomeStackLayout,
			"(home)/index": HomeScreen,
		});

		const lastItem = screen.getByText("Última aula da lista");
		const tabBar = screen.getByRole("tab", { name: "Início" }).parent?.parent;

		expect(styleOf(lastItem.parent)).toMatchObject({ paddingBottom: 0 });
		expect(styleOf(tabBar)).toMatchObject({ paddingBottom: BOTTOM_INSET });
		// A barra é irmã da área das telas, não uma camada sobre ela: por isso o último item
		// da rolagem não fica atrás da barra.
		expect(ancestorsOf(lastItem)).not.toContain(tabBar);
		expect(styleOf(tabBar).position).toBeUndefined();
	});

	it("shrinks the content area by the part the keyboard covers", async () => {
		const KEYBOARD_HEIGHT = 300;
		const CONTENT_TOP = 100;
		await renderOnDevice(
			<Screen>
				<Text>Salvar</Text>
			</Screen>,
		);
		const keyboardAvoidingArea = () =>
			scrollViewAround(screen.getByText("Salvar"))?.parent as HostElement;

		// O componente calcula a sobreposição a partir da própria posição e do quadro do teclado.
		await fireEvent(keyboardAvoidingArea(), "layout", {
			persist: () => undefined,
			nativeEvent: {
				layout: {
					x: 0,
					y: CONTENT_TOP,
					width: DEVICE_METRICS.frame.width,
					height: DEVICE_HEIGHT - CONTENT_TOP,
				},
			},
		});
		await act(async () => {
			DeviceEventEmitter.emit("keyboardWillShow", {
				duration: 0,
				easing: "keyboard",
				endCoordinates: {
					screenX: 0,
					screenY: DEVICE_HEIGHT - KEYBOARD_HEIGHT,
					width: DEVICE_METRICS.frame.width,
					height: KEYBOARD_HEIGHT,
				},
			});
		});

		await waitFor(() =>
			expect(styleOf(keyboardAvoidingArea())).toMatchObject({
				paddingBottom: KEYBOARD_HEIGHT,
			}),
		);
	});
});
