import { fireEvent, render, screen } from "@testing-library/react-native";

import { LessonPlansIntro } from "./lesson-plans-intro";

function renderIntro() {
	const actions = {
		onCreatePress: jest.fn(),
		onLessonsPress: jest.fn(),
		onActivitiesPress: jest.fn(),
	};
	return { actions, rendered: render(<LessonPlansIntro {...actions} />) };
}

describe("LessonPlansIntro", () => {
	it("shows the question, the create button and the two shortcuts of the design", async () => {
		await renderIntro().rendered;

		expect(
			screen.getByRole("header", {
				name: "Pronto para criar seu plano de aula?",
			}),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: "Criar Plano com IARA" }),
		).toBeOnTheScreen();
		expect(
			screen.getAllByRole("link").map((link) => link.props.accessibilityLabel),
		).toEqual(["Minhas aulas", "Minhas atividades"]);
	});

	it.each([
		["button", "Criar Plano com IARA", "onCreatePress"],
		["link", "Minhas aulas", "onLessonsPress"],
		["link", "Minhas atividades", "onActivitiesPress"],
	] as const)(
		"calls only the action of the %s %s",
		async (role, name, action) => {
			const { actions, rendered } = renderIntro();
			await rendered;

			await fireEvent.press(screen.getByRole(role, { name }));

			expect(actions[action]).toHaveBeenCalledTimes(1);
			expect(
				Object.values(actions).reduce(
					(calls, mock) => calls + mock.mock.calls.length,
					0,
				),
			).toBe(1);
		},
	);
});
