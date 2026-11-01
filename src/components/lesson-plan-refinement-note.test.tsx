import { render, screen } from "@testing-library/react-native";

import { LessonPlanRefinementNote } from "./lesson-plan-refinement-note";

describe("LessonPlanRefinementNote", () => {
	it("says in text that the plan is a refined version and shows the request", async () => {
		await render(
			<LessonPlanRefinementNote instructions="Inclua uma atividade em grupo." />,
		);

		expect(screen.getByText("Versão refinada")).toBeOnTheScreen();
		expect(screen.getByText("Pedido de refinamento")).toBeOnTheScreen();
		expect(
			screen.getByText("Inclua uma atividade em grupo."),
		).toBeOnTheScreen();
	});
});
