import { useRouter } from "expo-router";
import {
	cleanup,
	fireEvent,
	renderRouter,
	screen,
} from "expo-router/testing-library";
import { Pressable, Text } from "react-native";

import { useGoBack } from "./use-go-back";

function ListScreen() {
	const router = useRouter();
	return (
		<Pressable
			accessibilityRole="button"
			onPress={() => router.push("/wellbeing")}
		>
			<Text>Abrir detalhe</Text>
		</Pressable>
	);
}

function DetailScreen() {
	const goBack = useGoBack("/profile");
	return (
		<Pressable accessibilityRole="button" onPress={goBack}>
			<Text>Voltar</Text>
		</Pressable>
	);
}

function FallbackScreen() {
	return <Text>Destino padrão</Text>;
}

// As rotas de mentira usam caminhos que existem no app: com as rotas tipadas, o roteador só
// aceita esses.
const ROUTES = {
	index: ListScreen,
	wellbeing: DetailScreen,
	profile: FallbackScreen,
};

describe("useGoBack", () => {
	afterEach(async () => {
		await cleanup();
	});

	it("goes back to the previous screen when there is one", async () => {
		const router = renderRouter(ROUTES);
		await router;
		await fireEvent.press(
			screen.getByRole("button", { name: "Abrir detalhe" }),
		);
		expect(router.getPathname()).toBe("/wellbeing");

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/");
	});

	it("goes to the fallback when the screen was opened directly", async () => {
		const router = renderRouter(ROUTES, { initialUrl: "/wellbeing" });
		await router;

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(router.getPathname()).toBe("/profile");
		expect(screen.getByText("Destino padrão")).toBeOnTheScreen();
	});
});
