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
			fileCount={3}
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

	it("shows the number of files", async () => {
		await renderCard({ fileCount: 3 });

		expect(screen.getByText("3 Arquivos")).toBeOnTheScreen();
	});

	it("uses the singular for a single file", async () => {
		await renderCard({ fileCount: 1 });

		expect(screen.getByText("1 Arquivo")).toBeOnTheScreen();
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
