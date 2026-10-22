import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MODAL_CARD_BACKDROP_TEST_ID } from "@/components/ui/modal-card";

import {
	NO_NOTIFICATIONS_MESSAGE,
	NotificationsModal,
} from "./notifications-modal";

const NOTIFICATIONS = [
	{
		id: "1",
		title: "Aula em breve",
		message: "Sua aula começa em 30 minutos.",
	},
	{ id: "2", title: "Plano pronto", message: "Seu plano de aula foi gerado." },
];

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderModal(
	props: Partial<ComponentProps<typeof NotificationsModal>>,
) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<NotificationsModal
				visible
				notifications={NOTIFICATIONS}
				onRequestClose={jest.fn()}
				{...props}
			/>
		</SafeAreaProvider>,
	);
}

describe("NotificationsModal", () => {
	it("lists each notification with its title and message", async () => {
		await renderModal({});

		expect(
			screen.getByRole("header", { name: "Notificações" }),
		).toBeOnTheScreen();
		for (const { title, message } of NOTIFICATIONS) {
			expect(screen.getByText(title)).toBeOnTheScreen();
			expect(screen.getByText(message)).toBeOnTheScreen();
		}
		expect(screen.queryByText(NO_NOTIFICATIONS_MESSAGE)).toBeNull();
	});

	it("says there is nothing when the list is empty", async () => {
		await renderModal({ notifications: [] });

		expect(screen.getByText(NO_NOTIFICATIONS_MESSAGE)).toBeOnTheScreen();
		expect(screen.queryByText("Aula em breve")).toBeNull();
	});

	it("closes from the Fechar button", async () => {
		const onRequestClose = jest.fn();
		await renderModal({ onRequestClose });

		await fireEvent.press(screen.getByRole("button", { name: "Fechar" }));

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("closes when the backdrop is pressed", async () => {
		const onRequestClose = jest.fn();
		await renderModal({ onRequestClose });

		await fireEvent.press(
			screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
				includeHiddenElements: true,
			}),
		);

		expect(onRequestClose).toHaveBeenCalledTimes(1);
	});

	it("shows nothing while hidden", async () => {
		await renderModal({ visible: false });

		expect(screen.queryByRole("header", { name: "Notificações" })).toBeNull();
	});
});
