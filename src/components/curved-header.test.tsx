import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { StyleSheet, Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Sizes } from "@/constants/theme";

import { CURVED_HEADER_CURVE_TEST_ID, CurvedHeader } from "./curved-header";

const TOP_INSET = 47;
const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: TOP_INSET, left: 0, right: 0, bottom: 34 },
};

function renderOnDevice(header: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{header}
		</SafeAreaProvider>,
	);
}

describe("CurvedHeader", () => {
	it("shows the screen name as a header", async () => {
		await renderOnDevice(<CurvedHeader title="Minhas Aulas" />);

		expect(
			screen.getByRole("header", { name: "Minhas Aulas" }),
		).toBeOnTheScreen();
	});

	it("shows no back button when the screen gives no back action", async () => {
		await renderOnDevice(<CurvedHeader title="Agenda" />);

		expect(screen.queryByRole("button")).not.toBeOnTheScreen();
	});

	it("shows a back button labelled Voltar that calls the back action", async () => {
		const onBackPress = jest.fn();
		await renderOnDevice(
			<CurvedHeader title="Minhas Aulas" onBackPress={onBackPress} />,
		);

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(onBackPress).toHaveBeenCalledTimes(1);
	});

	it("renders the extra content it receives", async () => {
		await renderOnDevice(
			<CurvedHeader title="Meu Perfil">
				<Text>Maria Souza</Text>
			</CurvedHeader>,
		);

		expect(screen.getByText("Maria Souza")).toBeOnTheScreen();
	});

	it("draws only the extra content, below the top safe area, when there is no title and no back action", async () => {
		await renderOnDevice(
			<CurvedHeader>
				<Text>Olá, Ana!</Text>
			</CurvedHeader>,
		);

		const coloredArea = screen.getByText("Olá, Ana!").parent;

		expect(screen.queryByRole("header")).not.toBeOnTheScreen();
		expect(screen.queryByRole("button")).not.toBeOnTheScreen();
		expect(StyleSheet.flatten(coloredArea?.props.style)).toMatchObject({
			paddingTop: TOP_INSET,
		});
	});

	it("keeps the back button when there is no title", async () => {
		const onBackPress = jest.fn();
		await renderOnDevice(<CurvedHeader onBackPress={onBackPress} />);

		await fireEvent.press(screen.getByRole("button", { name: "Voltar" }));

		expect(onBackPress).toHaveBeenCalledTimes(1);
	});

	it("announces no empty header when there is a back action but no title", async () => {
		await renderOnDevice(<CurvedHeader onBackPress={jest.fn()} />);

		expect(screen.queryByRole("header")).not.toBeOnTheScreen();
		expect(screen.getByRole("button", { name: "Voltar" })).toBeOnTheScreen();
	});

	it("keeps the title and the extra content below the top safe area, inside the colored area", async () => {
		await renderOnDevice(
			<CurvedHeader title="Meu Perfil">
				<Text>Maria Souza</Text>
			</CurvedHeader>,
		);

		const coloredArea = screen.getByText("Maria Souza").parent;
		const titleRow = screen.getByRole("header", { name: "Meu Perfil" }).parent;

		expect(titleRow?.parent).toBe(coloredArea);
		expect(StyleSheet.flatten(coloredArea?.props.style)).toMatchObject({
			paddingTop: TOP_INSET,
		});
	});

	it("is as tall as the header size at the center, counting the curve", async () => {
		await renderOnDevice(<CurvedHeader title="Agenda" />);

		const titleRow = screen.getByRole("header", { name: "Agenda" }).parent;
		const curve = screen.getByTestId(CURVED_HEADER_CURVE_TEST_ID);
		const straightHeight = StyleSheet.flatten(titleRow?.props.style).minHeight;
		const curveDepth = StyleSheet.flatten(curve.props.style).height;

		expect(curveDepth).toBe(Sizes["header-curve"]);
		expect(straightHeight + curveDepth).toBe(Sizes.header);
	});

	it("draws the curve across the whole width, in the header color, hidden from the screen reader", async () => {
		await renderOnDevice(<CurvedHeader title="Agenda" />);

		const curve = screen.getByTestId(CURVED_HEADER_CURVE_TEST_ID);

		expect(StyleSheet.flatten(curve.props.style)).toMatchObject({
			width: "100%",
		});
		// Sem manter a proporção: é o que deixa a curva esticar na largura sem ficar mais funda.
		expect(curve).toHaveProp("align", "none");
		expect(curve).toHaveProp("accessible", false);
		expect(curve).toHaveProp("importantForAccessibility", "no");
		expect(JSON.stringify(curve)).toContain(
			JSON.stringify({
				type: 0,
				payload: colorPayload(Colors["primary-dark"]),
			}),
		);
	});
});

const OPAQUE_ALPHA = 0xff000000;

// O `react-native-svg` entrega a cor ao lado nativo como inteiro ARGB.
function colorPayload(hexColor: string) {
	return OPAQUE_ALPHA + Number.parseInt(hexColor.slice(1), 16);
}
