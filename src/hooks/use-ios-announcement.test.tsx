import { render } from "@testing-library/react-native";
import { AccessibilityInfo, Platform } from "react-native";

import { useIosAnnouncement } from "./use-ios-announcement";

type AnnouncerProps = { message?: string };

function Announcer({ message }: AnnouncerProps) {
	useIosAnnouncement(message);
	return null;
}

describe("useIosAnnouncement", () => {
	// O preset do React Native já entrega `announceForAccessibility` como mock.
	const announce = jest.mocked(AccessibilityInfo.announceForAccessibility);

	// O ambiente de teste pode montar o efeito mais de uma vez: o que importa é quais
	// mensagens foram anunciadas, e em que ordem.
	function announcedMessages() {
		const messages = announce.mock.calls.map(([message]) => message);
		return messages.filter(
			(message, index) => index === 0 || message !== messages[index - 1],
		);
	}

	function usePlatform(platform: typeof Platform.OS) {
		jest.replaceProperty(Platform, "OS", platform);
	}

	beforeEach(() => {
		announce.mockClear();
	});

	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("announces the message on iOS", async () => {
		usePlatform("ios");

		await render(<Announcer message="Sem conexão" />);

		expect(announcedMessages()).toEqual(["Sem conexão"]);
	});

	it("announces again when the message changes", async () => {
		usePlatform("ios");
		const { rerender } = await render(<Announcer message="Sem conexão" />);

		await rerender(<Announcer message="Não foi possível carregar" />);

		expect(announcedMessages()).toEqual([
			"Sem conexão",
			"Não foi possível carregar",
		]);
	});

	it("announces nothing while there is no message", async () => {
		usePlatform("ios");

		await render(<Announcer />);

		expect(announce).not.toHaveBeenCalled();
	});

	it("leaves the announcement to the live region on Android", async () => {
		usePlatform("android");

		await render(<Announcer message="Sem conexão" />);

		expect(announce).not.toHaveBeenCalled();
	});
});
