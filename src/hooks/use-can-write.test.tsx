import { onlineManager } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { useCanWrite } from "./use-can-write";

function WriteProbe() {
	const canWrite = useCanWrite();
	return <Text>{canWrite ? "pode gravar" : "não pode gravar"}</Text>;
}

describe("useCanWrite", () => {
	afterEach(async () => {
		await act(async () => onlineManager.setOnline(true));
	});

	it("allows writing while the device is online", async () => {
		onlineManager.setOnline(true);

		await render(<WriteProbe />);

		expect(screen.getByText("pode gravar")).toBeOnTheScreen();
	});

	it("blocks writing while the device is offline", async () => {
		onlineManager.setOnline(false);

		await render(<WriteProbe />);

		expect(screen.getByText("não pode gravar")).toBeOnTheScreen();
	});

	it("follows the network as it drops and comes back", async () => {
		await render(<WriteProbe />);

		await act(async () => onlineManager.setOnline(false));
		expect(screen.getByText("não pode gravar")).toBeOnTheScreen();

		await act(async () => onlineManager.setOnline(true));
		expect(screen.getByText("pode gravar")).toBeOnTheScreen();
	});
});
