import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import { FormAlert } from "./form-alert";

const MESSAGE = "E-mail ou senha incorretos.";

function classesOf(element: ReturnType<typeof screen.getByRole>) {
	return String(element.props.className).split(" ");
}

describe("FormAlert", () => {
	const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);

	beforeEach(() => {
		announce.mockClear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the message as an alert", async () => {
		await render(<FormAlert message={MESSAGE} />);

		expect(screen.getByRole("alert")).toHaveTextContent(MESSAGE);
	});

	it("is a live region, so Android announces it when it appears", async () => {
		await render(<FormAlert message={MESSAGE} />);

		expect(screen.getByRole("alert").props.accessibilityLiveRegion).toBe(
			"polite",
		);
	});

	it("announces the message on iOS, which has no live region", async () => {
		jest.replaceProperty(Platform, "OS", "ios");

		await render(<FormAlert message={MESSAGE} />);

		expect(announce).toHaveBeenCalledWith(MESSAGE);
	});

	it("uses the error color by default", async () => {
		await render(<FormAlert message={MESSAGE} />);

		expect(classesOf(screen.getByRole("alert"))).toContain("text-error");
	});

	it("uses another color for a success notice", async () => {
		await render(<FormAlert tone="success" message="Senha alterada." />);

		const alert = screen.getByRole("alert");
		expect(classesOf(alert)).toContain("text-primary-dark");
		expect(classesOf(alert)).not.toContain("text-error");
	});
});
