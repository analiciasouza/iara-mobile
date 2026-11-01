import { fireEvent, render, screen } from "@testing-library/react-native";

import { LessonPlanCard } from "./lesson-plan-card";

const TITLE = "Geopolítica da Guerra Fria";
const MENU_LABEL = `Mais ações: ${TITLE}`;

type CardProps = Partial<Parameters<typeof LessonPlanCard>[0]>;

function renderCard(props: CardProps = {}) {
	return render(
		<LessonPlanCard
			title={TITLE}
			subject="Sociologia"
			grade="Ensino Médio"
			status="COMPLETED"
			progressPercent={100}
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

	it("marks a refined version in text, also in the name of its menu", async () => {
		await renderCard({ isRefined: true });

		expect(screen.getByText("Versão refinada")).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: `${MENU_LABEL}, Versão refinada` }),
		).toBeOnTheScreen();
	});

	it("shows no mark on an original plan", async () => {
		await renderCard();

		expect(screen.queryByText("Versão refinada")).toBeNull();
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

	it("calls the menu action when the menu button is pressed", async () => {
		const onMenuPress = jest.fn();
		await renderCard({ onMenuPress });

		await fireEvent.press(screen.getByRole("button", { name: MENU_LABEL }));

		expect(onMenuPress).toHaveBeenCalledTimes(1);
	});

	it("has no other control: the plan opens from the menu", async () => {
		await renderCard();

		expect(screen.getAllByRole("button")).toHaveLength(1);
		expect(screen.queryByRole("link")).toBeNull();
	});
});
