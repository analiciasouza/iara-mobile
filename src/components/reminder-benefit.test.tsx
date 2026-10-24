import { render, screen } from "@testing-library/react-native";
import Moon from "lucide-react-native/icons/moon";

import { ReminderBenefit } from "./reminder-benefit";

const TITLE = "Respeito ao seu descanso";
const DESCRIPTION =
	"Silêncio total garantido nos períodos livres, noites e fins de semana.";

describe("ReminderBenefit", () => {
	beforeEach(async () => {
		await render(
			<ReminderBenefit icon={Moon} title={TITLE} description={DESCRIPTION} />,
		);
	});

	it("shows the title and the description", () => {
		expect(screen.getByText(TITLE)).toBeOnTheScreen();
		expect(screen.getByText(DESCRIPTION)).toBeOnTheScreen();
	});

	it("is read as a single item, with the title and the description", () => {
		expect(screen.getByLabelText(`${TITLE}. ${DESCRIPTION}`)).toHaveProp(
			"accessible",
			true,
		);
	});

	it("is a form-colored card", () => {
		const card = screen.getByLabelText(`${TITLE}. ${DESCRIPTION}`);

		expect(String(card.props.className).split(" ")).toEqual(
			expect.arrayContaining(["bg-surface-form", "rounded-card"]),
		);
	});
});
