import { render, screen } from "@testing-library/react-native";

import { ChatBubble } from "./chat-bubble";

const MESSAGE = "Qual é a disciplina e para qual turma planejaremos?";

describe("ChatBubble", () => {
	it("shows the message", async () => {
		await render(<ChatBubble message={MESSAGE} />);

		expect(screen.getByText(MESSAGE)).toBeOnTheScreen();
	});

	it("tells the screen reader that IARA is the one speaking", async () => {
		await render(<ChatBubble message={MESSAGE} />);

		expect(screen.getByLabelText(`IARA: ${MESSAGE}`)).toBeOnTheScreen();
	});

	it("draws the dark bubble of the design, with light text", async () => {
		await render(<ChatBubble message={MESSAGE} />);

		const bubble = screen.getByLabelText(`IARA: ${MESSAGE}`);

		expect(String(bubble.props.className).split(" ")).toContain("bg-bubble");
		expect(
			String(screen.getByText(MESSAGE).props.className).split(" "),
		).toContain("text-on-primary");
	});
});
