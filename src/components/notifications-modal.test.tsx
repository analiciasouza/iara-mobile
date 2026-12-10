import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { MODAL_CARD_BACKDROP_TEST_ID } from "@/components/ui/modal-card";
import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import { freezeDateAt, instantAt } from "@/test-support/lesson-fixtures";

import {
	LOAD_MORE_NOTIFICATIONS_LABEL,
	LOADING_MORE_NOTIFICATIONS_LABEL,
	LOADING_NOTIFICATIONS_LABEL,
	NO_NOTIFICATIONS_MESSAGE,
	NOTIFICATIONS_LIST_TEST_ID,
	NotificationsModal,
} from "./notifications-modal";

const NOTIFICATIONS = [
	{
		id: "1",
		title: "Plano de aula pronto",
		message: "O plano Revolução Industrial está pronto.",
		created_at: instantAt(0, 10, 30),
	},
	{
		id: "2",
		title: "Lembrete de atividade",
		message: "Leitura do capítulo 3 começa em breve.",
		created_at: instantAt(-4, 8, 5),
	},
];

const READY = { kind: "ready", isOffline: false } as const;

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderModal(
	props: Partial<ComponentProps<typeof NotificationsModal>> = {},
) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<NotificationsModal
				visible
				state={READY}
				notifications={NOTIFICATIONS}
				isLoadingMore={false}
				loadMoreError={null}
				onEndReached={jest.fn()}
				onLoadMorePress={jest.fn()}
				onRequestClose={jest.fn()}
				{...props}
			/>
		</SafeAreaProvider>,
	);
}

describe("NotificationsModal", () => {
	beforeEach(() => {
		freezeDateAt();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("lists each notification with its title, message and local time", async () => {
		await renderModal();

		expect(
			screen.getByRole("header", { name: "Notificações" }),
		).toBeOnTheScreen();
		for (const { title, message } of NOTIFICATIONS) {
			expect(screen.getByText(title)).toBeOnTheScreen();
			expect(screen.getByText(message)).toBeOnTheScreen();
		}
		expect(screen.getByText("Hoje, 10:30")).toBeOnTheScreen();
		expect(screen.getByText("10/09/2026, 08:05")).toBeOnTheScreen();
		expect(screen.queryByText(NO_NOTIFICATIONS_MESSAGE)).toBeNull();
	});

	it("says there is nothing when the list is empty", async () => {
		await renderModal({ notifications: [] });

		expect(screen.getByText(NO_NOTIFICATIONS_MESSAGE)).toBeOnTheScreen();
		expect(screen.queryByText("Plano de aula pronto")).toBeNull();
	});

	it("announces the loading of the first page", async () => {
		await renderModal({ state: { kind: "loading" }, notifications: [] });

		expect(
			screen.getByRole("progressbar", { name: LOADING_NOTIFICATIONS_LABEL }),
		).toBeOnTheScreen();
		expect(screen.queryByText(NO_NOTIFICATIONS_MESSAGE)).toBeNull();
	});

	it("shows the error with a way to try again", async () => {
		const retry = jest.fn();
		await renderModal({
			state: {
				kind: "error",
				message: "Não foi possível carregar.",
				retry,
				isRetrying: false,
			},
			notifications: [],
		});

		expect(screen.getByText("Não foi possível carregar.")).toBeOnTheScreen();

		await fireEvent.press(
			screen.getByRole("button", { name: "Tentar novamente" }),
		);

		expect(retry).toHaveBeenCalledTimes(1);
	});

	it("warns that the cached notifications may be outdated without connection", async () => {
		await renderModal({ state: { kind: "ready", isOffline: true } });

		expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
		expect(screen.getByText("Plano de aula pronto")).toBeOnTheScreen();
	});

	it("asks for the next page near the end of the list", async () => {
		const onEndReached = jest.fn();
		await renderModal({ onEndReached });

		await fireEvent(
			screen.getByTestId(NOTIFICATIONS_LIST_TEST_ID),
			"endReached",
		);

		expect(onEndReached).toHaveBeenCalled();
	});

	it("shows the progress of the next page", async () => {
		await renderModal({ isLoadingMore: true });

		expect(
			screen.getByRole("progressbar", {
				name: LOADING_MORE_NOTIFICATIONS_LABEL,
			}),
		).toBeOnTheScreen();
	});

	it("shows the failure of the next page with a way to ask for it again", async () => {
		const onLoadMorePress = jest.fn();
		await renderModal({
			loadMoreError: "Sem conexão com a internet.",
			onLoadMorePress,
		});

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Sem conexão com a internet.",
		);

		await fireEvent.press(
			screen.getByRole("button", { name: LOAD_MORE_NOTIFICATIONS_LABEL }),
		);

		expect(onLoadMorePress).toHaveBeenCalledTimes(1);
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
