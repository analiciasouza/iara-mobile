import { render, screen } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import { Colors, Sizes } from "@/constants/theme";

import { OFFLINE_NOTICE_MESSAGE, OfflineNotice } from "./offline-notice";

const SVG_HOST = "RNSVGSvgView";

type HostElement = ReturnType<typeof screen.getByRole>;

function descendantsOf(element: HostElement): HostElement[] {
	return element.children.flatMap((child) =>
		typeof child === "string" ? [] : [child, ...descendantsOf(child)],
	);
}

describe("OfflineNotice", () => {
	// O preset do React Native já entrega `announceForAccessibility` como mock.
	const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);

	beforeEach(() => {
		announce.mockClear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("says in words that there is no connection", async () => {
		await render(<OfflineNotice />);

		expect(screen.getByText(/sem conexão/)).toBeOnTheScreen();
	});

	it("warns that what is on the screen may be out of date", async () => {
		await render(<OfflineNotice />);

		expect(screen.getByText(/pode estar desatualizado/)).toBeOnTheScreen();
	});

	it("warns that creating or editing needs a connection", async () => {
		await render(<OfflineNotice />);

		expect(screen.getByText(/criar ou editar exige conexão/)).toBeOnTheScreen();
	});

	it("is a single alert in a live region, read with the whole message", async () => {
		await render(<OfflineNotice />);

		const alert = screen.getByRole("alert", { name: OFFLINE_NOTICE_MESSAGE });

		expect(alert).toHaveProp("accessibilityLiveRegion", "polite");
	});

	it("announces itself on iOS, which has no live region", async () => {
		jest.replaceProperty(Platform, "OS", "ios");

		await render(<OfflineNotice />);

		expect(announce).toHaveBeenCalledWith(OFFLINE_NOTICE_MESSAGE);
	});

	it("does not announce twice on Android, where the live region already does it", async () => {
		jest.replaceProperty(Platform, "OS", "android");

		await render(<OfflineNotice />);

		expect(announce).not.toHaveBeenCalled();
	});

	it("pairs the text with an icon, so the warning does not rely on color", async () => {
		await render(<OfflineNotice />);

		const icons = descendantsOf(screen.getByRole("alert")).filter(
			({ type }) => type === SVG_HOST,
		);

		expect(icons).toHaveLength(1);
		expect(icons[0]).toHaveProp("stroke", Colors.text);
		expect(icons[0]).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});

	it("is drawn as a warning card with theme tokens", async () => {
		await render(<OfflineNotice />);

		expect(
			String(screen.getByRole("alert").props.className).split(" "),
		).toEqual(expect.arrayContaining(["bg-status-warning", "rounded-card"]));
	});
});
