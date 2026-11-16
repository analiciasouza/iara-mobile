import { fireEvent, render, screen } from "@testing-library/react-native";

import { LessonPlanCard } from "./lesson-plan-card";

const TITLE = "Geopolítica da Guerra Fria";
const MENU_LABEL = `Mais ações: ${TITLE}`;
const CARD_LABEL = `${TITLE}, Sociologia, Ensino Médio, Concluído 100%`;

type CardProps = Partial<Parameters<typeof LessonPlanCard>[0]>;

function renderCard(props: CardProps = {}) {
	return render(
		<LessonPlanCard
			title={TITLE}
			subject="Sociologia"
			grade="Ensino Médio"
			status="COMPLETED"
			progressPercent={100}
			onPress={jest.fn()}
			onMenuPress={jest.fn()}
			{...props}
		/>,
	);
}

describe("LessonPlanCard", () => {
	it("shows the title and the subject with the class, as in the design", async () => {
		await renderCard();

		expect(screen.getByText(TITLE)).toBeOnTheScreen();
		expect(screen.getByText("Sociologia • Ensino Médio")).toBeOnTheScreen();
	});

	it("shows the status with its percent", async () => {
		await renderCard({ status: "PROCESSING", progressPercent: 40 });

		expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
	});

	it("shows the status without percent when there is none", async () => {
		await renderCard({ status: "FAILED", progressPercent: null });

		expect(screen.getByText("Erro ao Processar")).toBeOnTheScreen();
	});

	it("does not show a number of files, left out of the MVP", async () => {
		await renderCard();

		expect(screen.queryByText(/arquivo/i)).toBeNull();
	});

	it("names the menu button after the plan and gives it a 44pt touch area", async () => {
		await renderCard();

		const menuButton = screen.getByRole("button", { name: MENU_LABEL });

		expect(String(menuButton.props.className).split(" ")).toEqual(
			expect.arrayContaining(["min-h-touch", "min-w-touch"]),
		);
	});

	it("calls only the menu action when the menu button is pressed", async () => {
		const onPress = jest.fn();
		const onMenuPress = jest.fn();
		await renderCard({ onPress, onMenuPress });

		await fireEvent.press(screen.getByRole("button", { name: MENU_LABEL }));

		expect(onMenuPress).toHaveBeenCalledTimes(1);
		expect(onPress).not.toHaveBeenCalled();
	});

	it("opens the plan when the card is pressed, without opening the menu", async () => {
		const onPress = jest.fn();
		const onMenuPress = jest.fn();
		await renderCard({ onPress, onMenuPress });

		await fireEvent.press(screen.getByRole("link", { name: CARD_LABEL }));

		expect(onPress).toHaveBeenCalledTimes(1);
		expect(onMenuPress).not.toHaveBeenCalled();
	});

	it("opens the plan when the text of the card is pressed", async () => {
		const onPress = jest.fn();
		await renderCard({ onPress });

		await fireEvent.press(screen.getByText(TITLE));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("names the card link after the title, subject, class and status", async () => {
		await renderCard({ status: "FAILED", progressPercent: null });

		expect(
			screen.getByRole("link", {
				name: `${TITLE}, Sociologia, Ensino Médio, Erro ao Processar`,
			}),
		).toBeOnTheScreen();
	});

	it("keeps the menu button outside the card link, reachable by the screen reader", async () => {
		await renderCard();

		const cardLink = screen.getByRole("link", { name: CARD_LABEL });
		const menuButton = screen.getByRole("button", { name: MENU_LABEL });

		expect(cardLink).not.toContainElement(menuButton);
		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(screen.getAllByRole("button")).toHaveLength(1);
	});
});
