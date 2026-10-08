import { onlineManager } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { useIsOnline } from "./use-is-online";

function NetworkProbe() {
	const isOnline = useIsOnline();
	return <Text>{isOnline ? "com rede" : "sem rede"}</Text>;
}

describe("useIsOnline", () => {
	afterEach(async () => {
		await act(async () => onlineManager.setOnline(true));
	});

	it("reports the device as online while the network is available", async () => {
		onlineManager.setOnline(true);

		await render(<NetworkProbe />);

		expect(screen.getByText("com rede")).toBeOnTheScreen();
	});

	it("reports the device as offline when it mounts without network", async () => {
		onlineManager.setOnline(false);

		await render(<NetworkProbe />);

		expect(screen.getByText("sem rede")).toBeOnTheScreen();
	});

	it("follows the network as it drops and comes back", async () => {
		onlineManager.setOnline(true);
		await render(<NetworkProbe />);

		await act(async () => onlineManager.setOnline(false));
		expect(screen.getByText("sem rede")).toBeOnTheScreen();

		await act(async () => onlineManager.setOnline(true));
		expect(screen.getByText("com rede")).toBeOnTheScreen();
	});

	it("stops listening to the network once the screen is gone", async () => {
		const stopListening = jest.fn();
		const subscribe = jest
			.spyOn(onlineManager, "subscribe")
			.mockReturnValue(stopListening);
		const { unmount } = await render(<NetworkProbe />);

		await unmount();

		expect(subscribe).toHaveBeenCalled();
		expect(stopListening).toHaveBeenCalled();
		subscribe.mockRestore();
	});
});
