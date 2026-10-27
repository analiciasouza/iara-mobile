import { render, screen } from "@testing-library/react-native";

import type { PlanContent } from "@/api/lesson-plans";

import { LessonPlanContent } from "./lesson-plan-content";

type HostElement = ReturnType<typeof screen.getByText>;

const CONTENT: PlanContent = {
	objectives: [
		"Compreender a bipolaridade do pós-guerra",
		"Relacionar a Guerra Fria ao presente",
	],
	steps: [
		{
			title: "Abertura",
			duration_minutes: 10,
			description: "Pergunta disparadora sobre o mundo dividido.",
		},
		{
			title: "Debate",
			duration_minutes: 25,
			description: "Grupos defendem cada bloco.",
		},
	],
	resources: ["Mapa-múndi de 1960"],
	assessment: "Participação no debate.",
};

const EMPTY_CONTENT: PlanContent = {
	objectives: [],
	steps: [],
	resources: [],
	assessment: "",
};

function classesOf(element: HostElement) {
	return String(element.props.className).split(" ");
}

function headerTitles() {
	return screen.queryAllByRole("header").map((header) => header.props.children);
}

describe("LessonPlanContent", () => {
	it("shows the four sections in the order decided for the detail", async () => {
		await render(<LessonPlanContent content={CONTENT} />);

		expect(headerTitles()).toEqual([
			"Objetivos",
			"Desenvolvimento",
			"Recursos",
			"Avaliação",
		]);
	});

	it("draws the section titles in the subtitle style of the app texts", async () => {
		await render(<LessonPlanContent content={CONTENT} />);

		expect(
			classesOf(screen.getByRole("header", { name: "Objetivos" })),
		).toEqual(expect.arrayContaining(["font-sans-semibold", "text-body"]));
	});

	it("lists the objectives and the resources with a bullet that is not read", async () => {
		await render(<LessonPlanContent content={CONTENT} />);

		expect(screen.getByText(CONTENT.objectives[0])).toBeOnTheScreen();
		expect(screen.getByText(CONTENT.objectives[1])).toBeOnTheScreen();
		expect(screen.getByText(CONTENT.resources[0])).toBeOnTheScreen();
		const bullets = screen.getAllByText("•");
		expect(bullets).toHaveLength(3);
		for (const bullet of bullets) {
			expect(bullet).toHaveProp("accessible", false);
			expect(bullet).toHaveProp("importantForAccessibility", "no");
		}
	});

	it("numbers the steps, each with its title, minutes and description", async () => {
		await render(<LessonPlanContent content={CONTENT} />);

		expect(screen.getByText("1.")).toBeOnTheScreen();
		expect(screen.getByText("2.")).toBeOnTheScreen();
		expect(screen.getByText("Abertura")).toBeOnTheScreen();
		expect(screen.getByText("10 min")).toBeOnTheScreen();
		expect(
			screen.getByText("Pergunta disparadora sobre o mundo dividido."),
		).toBeOnTheScreen();
		expect(screen.getByText("Debate")).toBeOnTheScreen();
		expect(screen.getByText("25 min")).toBeOnTheScreen();
		expect(classesOf(screen.getByText("Abertura"))).toContain("font-sans-bold");
	});

	it("keeps the bullets out of the steps, which are numbered", async () => {
		await render(
			<LessonPlanContent
				content={{ ...CONTENT, objectives: [], resources: [] }}
			/>,
		);

		expect(screen.queryByText("•")).toBeNull();
		expect(screen.getByText("1.")).toBeOnTheScreen();
	});

	it("shows the assessment as text", async () => {
		await render(<LessonPlanContent content={CONTENT} />);

		const assessment = screen.getByText(CONTENT.assessment);

		expect(classesOf(assessment)).toEqual(
			expect.arrayContaining(["font-sans", "text-body", "text-text"]),
		);
	});

	it("skips every section that came empty", async () => {
		await render(
			<LessonPlanContent
				content={{ ...EMPTY_CONTENT, resources: ["Projetor"] }}
			/>,
		);

		expect(headerTitles()).toEqual(["Recursos"]);
		expect(screen.getByText("Projetor")).toBeOnTheScreen();
	});

	it("skips the assessment made only of spaces", async () => {
		await render(
			<LessonPlanContent content={{ ...CONTENT, assessment: "  \n " }} />,
		);

		expect(screen.queryByRole("header", { name: "Avaliação" })).toBeNull();
	});

	it("draws nothing for a content with every section empty", async () => {
		await render(<LessonPlanContent content={EMPTY_CONTENT} />);

		expect(screen.queryByText(/./)).toBeNull();
	});
});
