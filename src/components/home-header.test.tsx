import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";
import { Text } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AVATAR_TEST_ID } from "@/components/ui/avatar";

import { HomeHeader } from "./home-header";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderOnDevice(header: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{header}
		</SafeAreaProvider>,
	);
}

function renderHeader(props: Partial<Parameters<typeof HomeHeader>[0]> = {}) {
	return renderOnDevice(
		<HomeHeader
			firstName="Alessandra"
			initials="AB"
			photoUrl={null}
			onNotificationsPress={jest.fn()}
			{...props}
		>
			<Text>Contadores</Text>
		</HomeHeader>,
	);
}

describe("HomeHeader", () => {
	it("greets the user by the first name, as a header", async () => {
		await renderHeader();

		expect(
			screen.getByRole("header", { name: "Olá, Alessandra!" }),
		).toBeOnTheScreen();
	});

	it("greets without a name while the user has not arrived", async () => {
		await renderHeader({ firstName: "" });

		expect(screen.getByRole("header", { name: "Olá!" })).toBeOnTheScreen();
	});

	it("shows the avatar with the initials, hidden from the screen reader", async () => {
		await renderHeader();

		expect(
			screen.getByTestId(AVATAR_TEST_ID, { includeHiddenElements: true }),
		).toHaveTextContent("AB");
		expect(screen.queryByText("AB")).toBeNull();
	});

	it("opens the notifications from the bell", async () => {
		const onNotificationsPress = jest.fn();
		await renderHeader({ onNotificationsPress });

		await fireEvent.press(screen.getByRole("button", { name: "Notificações" }));

		expect(onNotificationsPress).toHaveBeenCalledTimes(1);
	});

	it("shows the Atividade do dia block with the content it receives", async () => {
		await renderHeader();

		expect(
			screen.getByRole("header", { name: "Atividade do dia" }),
		).toBeOnTheScreen();
		expect(screen.getByText("Contadores")).toBeOnTheScreen();
	});

	it("has no back button and no screen title row", async () => {
		await renderHeader();

		expect(screen.queryByRole("button", { name: "Voltar" })).toBeNull();
		expect(screen.getAllByRole("header")).toHaveLength(2);
	});

	it("shows the photo of the user in the avatar when there is one", async () => {
		const photoUrl = "http://192.168.0.10:8000/media/users/ana.jpg";
		await renderHeader({ photoUrl });

		expect(
			screen.getByTestId("expo-image", { includeHiddenElements: true }),
		).toHaveProp("source", photoUrl);
	});
});
