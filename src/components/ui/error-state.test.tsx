import { fireEvent, render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import { ErrorState } from "./error-state";

const MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";

describe("ErrorState", () => {
	// O preset do React Native já entrega `announceForAccessibility` como mock.
	const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);

	beforeEach(() => {
		announce.mockClear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the message in the body text style", async () => {
		await render(<ErrorState message={MESSAGE} onRetry={jest.fn()} />);

		expect(
			String(screen.getByText(MESSAGE).props.className).split(" "),
		).toEqual(expect.arrayContaining(["font-sans", "text-body", "text-text"]));
	});

	it("exposes the message as an alert in a live region", async () => {
		await render(<ErrorState message={MESSAGE} onRetry={jest.fn()} />);

		const alert = screen.getByRole("alert");

		expect(alert).toHaveTextContent(MESSAGE);
		expect(alert).toHaveProp("accessibilityLiveRegion", "polite");
	});

	it("announces the message on iOS, which has no live region", async () => {
		jest.replaceProperty(Platform, "OS", "ios");

		await render(<ErrorState message={MESSAGE} onRetry={jest.fn()} />);

		expect(announce).toHaveBeenCalledWith(MESSAGE);
	});

	it("offers to try again with a primary button", async () => {
		await render(<ErrorState message={MESSAGE} onRetry={jest.fn()} />);

		const button = screen.getByRole("button", { name: "Tentar novamente" });

		expect(String(button.props.className).split(" ")).toEqual(
			expect.arrayContaining(["bg-primary", "min-h-button"]),
		);
	});

	it("tries again when the button is pressed", async () => {
		const onRetry = jest.fn();
		await render(<ErrorState message={MESSAGE} onRetry={onRetry} />);

		await fireEvent.press(
			screen.getByRole("button", { name: "Tentar novamente" }),
		);

		expect(onRetry).toHaveBeenCalledTimes(1);
	});

	it("names the button with the given label", async () => {
		await render(
			<ErrorState
				message={MESSAGE}
				retryLabel="Recarregar"
				onRetry={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Recarregar" }),
		).toBeOnTheScreen();
		expect(
			screen.queryByRole("button", { name: "Tentar novamente" }),
		).not.toBeOnTheScreen();
	});

	it("shows progress and ignores the press while trying again", async () => {
		const onRetry = jest.fn();
		await render(<ErrorState message={MESSAGE} retrying onRetry={onRetry} />);
		const button = screen.getByRole("button", {
			name: "Tentar novamente",
			busy: true,
		});

		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(onRetry).not.toHaveBeenCalled();
	});
});
