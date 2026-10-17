import { fireEvent, render, screen } from "@testing-library/react-native";

import { WeekLessonsSummary } from "./week-lessons-summary";

describe("WeekLessonsSummary", () => {
	it("says how many lessons are scheduled for the week", async () => {
		await render(
			<WeekLessonsSummary lessonCount={6} onDetailsPress={jest.fn()} />,
		);

		expect(
			screen.getByText(
				"Você possui o total de 6 aulas programadas para essa semana",
			),
		).toBeOnTheScreen();
	});

	it("uses the singular for a single lesson", async () => {
		await render(
			<WeekLessonsSummary lessonCount={1} onDetailsPress={jest.fn()} />,
		);

		expect(
			screen.getByText(
				"Você possui o total de 1 aula programada para essa semana",
			),
		).toBeOnTheScreen();
		expect(
			screen.getByText("Aula", { includeHiddenElements: true }),
		).toBeOnTheScreen();
	});

	it("keeps the plural for a week without lessons", async () => {
		await render(
			<WeekLessonsSummary lessonCount={0} onDetailsPress={jest.fn()} />,
		);

		expect(
			screen.getByText(
				"Você possui o total de 0 aulas programadas para essa semana",
			),
		).toBeOnTheScreen();
	});

	it("shows the number in the highlighted block, hidden from the screen reader that already reads the text", async () => {
		await render(
			<WeekLessonsSummary lessonCount={6} onDetailsPress={jest.fn()} />,
		);

		expect(screen.queryByText("6")).toBeNull();
		expect(
			screen.getByText("6", { includeHiddenElements: true }),
		).toBeOnTheScreen();
		expect(
			screen.getByText("Aulas", { includeHiddenElements: true }),
		).toBeOnTheScreen();
	});

	it("runs the action of Ver detalhes", async () => {
		const onDetailsPress = jest.fn();
		await render(
			<WeekLessonsSummary lessonCount={6} onDetailsPress={onDetailsPress} />,
		);

		await fireEvent.press(screen.getByRole("button", { name: "Ver detalhes" }));

		expect(onDetailsPress).toHaveBeenCalledTimes(1);
	});
});
