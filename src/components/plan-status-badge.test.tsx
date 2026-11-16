import { render, screen } from "@testing-library/react-native";

import type { LessonPlanStatus } from "@/api/lesson-plans";

import {
	PLAN_STATUS_LABEL,
	PlanStatusBadge,
	planStatusText,
} from "./plan-status-badge";

function classesOf(text: string) {
	const pill = screen.getByText(text).parent;
	return String(pill?.props.className).split(" ");
}

describe("PlanStatusBadge", () => {
	it.each<[LessonPlanStatus, string, string]>([
		["COMPLETED", "Concluído", "bg-status-success"],
		["PENDING", "Em Andamento", "bg-status-warning"],
		["PROCESSING", "Em Andamento", "bg-status-warning"],
		["FAILED", "Erro ao Processar", "bg-status-error"],
	])(
		"shows %s as the text %s, on its status color",
		async (status, label, colorClass) => {
			await render(<PlanStatusBadge status={status} />);

			expect(screen.getByText(label)).toBeOnTheScreen();
			expect(classesOf(label)).toContain(colorClass);
		},
	);

	it("always says the status in text, whatever the color", () => {
		expect(Object.values(PLAN_STATUS_LABEL).every(Boolean)).toBe(true);
	});

	it("shows the progress percent after the label when it is given", async () => {
		await render(<PlanStatusBadge status="PROCESSING" progressPercent={40} />);

		expect(screen.getByText("Em Andamento 40%")).toBeOnTheScreen();
	});

	it("shows a percent of zero instead of hiding it", async () => {
		await render(<PlanStatusBadge status="PENDING" progressPercent={0} />);

		expect(screen.getByText("Em Andamento 0%")).toBeOnTheScreen();
	});

	it("shows only the label when the percent is null", async () => {
		await render(<PlanStatusBadge status="FAILED" progressPercent={null} />);

		expect(screen.getByText("Erro ao Processar")).toBeOnTheScreen();
		expect(screen.queryByText(/%/)).toBeNull();
	});

	it("gives the same text as the chip, for whoever reads the status aloud", () => {
		expect(planStatusText("COMPLETED", 100)).toBe("Concluído 100%");
		expect(planStatusText("FAILED")).toBe("Erro ao Processar");
	});
});
