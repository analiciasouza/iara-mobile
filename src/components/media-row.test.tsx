import { fireEvent, render, screen } from "@testing-library/react-native";
import Play from "lucide-react-native/icons/play";

import { MediaRow } from "./media-row";

const LABEL = "Vídeo – 5 min";

describe("MediaRow", () => {
	it("is a link named by its label", async () => {
		await render(<MediaRow icon={Play} label={LABEL} onPress={jest.fn()} />);

		expect(screen.getByRole("link", { name: LABEL })).toBeOnTheScreen();
		expect(screen.getByText(LABEL)).toBeOnTheScreen();
	});

	it("can be read with a longer name than the label it shows", async () => {
		await render(
			<MediaRow
				icon={Play}
				label={LABEL}
				accessibilityLabel={`${LABEL}: Respiração guiada`}
				onPress={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("link", { name: `${LABEL}: Respiração guiada` }),
		).toBeOnTheScreen();
		expect(screen.getByText(LABEL)).toBeOnTheScreen();
	});

	it("calls the action when pressed", async () => {
		const onPress = jest.fn();
		await render(<MediaRow icon={Play} label={LABEL} onPress={onPress} />);

		await fireEvent.press(screen.getByRole("link", { name: LABEL }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("has a touch area of at least 44pt", async () => {
		await render(<MediaRow icon={Play} label={LABEL} onPress={jest.fn()} />);

		expect(
			String(screen.getByRole("link").props.className).split(" "),
		).toContain("min-h-touch");
	});

	it("shows the supporting text below the label", async () => {
		await render(
			<MediaRow
				icon={Play}
				label="Meditação guiada"
				supportingText="youtube.com"
				onPress={jest.fn()}
			/>,
		);

		expect(screen.getByText("Meditação guiada")).toBeOnTheScreen();
		expect(screen.getByText("youtube.com")).toBeOnTheScreen();
	});

	it("tells the screen reader what pressing does, when given a hint", async () => {
		await render(
			<MediaRow
				icon={Play}
				label={LABEL}
				accessibilityHint="Abre no navegador"
				onPress={jest.fn()}
			/>,
		);

		expect(screen.getByRole("link", { name: LABEL })).toHaveProp(
			"accessibilityHint",
			"Abre no navegador",
		);
	});
});
