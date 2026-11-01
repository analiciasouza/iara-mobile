import { fireEvent, render, screen } from "@testing-library/react-native";

import { RecentLessonPlanItem } from "./recent-lesson-plan-item";

const PLAN = {
	title: "Geopolítica da Guerra Fria",
	subject: "Sociologia",
	grade: "1º ano Ensino Médio",
};

describe("RecentLessonPlanItem", () => {
	it("is a single link named by the title, the subject and the grade", async () => {
		await render(<RecentLessonPlanItem {...PLAN} onPress={jest.fn()} />);

		expect(
			screen.getByRole("link", {
				name: "Geopolítica da Guerra Fria, Sociologia • 1º ano Ensino Médio",
			}),
		).toBeOnTheScreen();
	});

	it("shows the title and the subject with the grade", async () => {
		await render(<RecentLessonPlanItem {...PLAN} onPress={jest.fn()} />);

		expect(screen.getByRole("link")).toHaveTextContent(
			"Geopolítica da Guerra FriaSociologia • 1º ano Ensino Médio",
		);
	});

	it("marks a refined version in text and in the name of the link", async () => {
		await render(
			<RecentLessonPlanItem {...PLAN} isRefined onPress={jest.fn()} />,
		);

		expect(screen.getByText("Versão refinada")).toBeOnTheScreen();
		expect(
			screen.getByRole("link", {
				name: "Geopolítica da Guerra Fria, Sociologia • 1º ano Ensino Médio, Versão refinada",
			}),
		).toBeOnTheScreen();
	});

	it("opens the plan when pressed", async () => {
		const onPress = jest.fn();
		await render(<RecentLessonPlanItem {...PLAN} onPress={onPress} />);

		await fireEvent.press(screen.getByRole("link"));

		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
