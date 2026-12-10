import { render, screen } from "@testing-library/react-native";

import { CounterTile, type CounterTone } from "./counter-tile";

const TONES: CounterTone[] = ["counter-1", "counter-2", "counter-3"];

describe("CounterTile", () => {
	it("is read as a single item with the number and the label", async () => {
		await render(<CounterTile value={3} label="Planos" tone="counter-1" />);

		expect(screen.getByLabelText("3 Planos")).toBeOnTheScreen();
	});

	it("shows the number and the label", async () => {
		await render(<CounterTile value={0} label="Aulas" tone="counter-2" />);

		const tile = screen.getByLabelText("0 Aulas");

		expect(tile).toHaveTextContent("0Aulas");
	});

	it.each(TONES)("paints the number with the %s token", async (tone) => {
		await render(<CounterTile value={7} label="Atividades" tone={tone} />);

		expect(screen.getByText("7")).toHaveProp(
			"className",
			expect.stringContaining(`text-${tone}`),
		);
	});
});
