import { fireEvent, render, screen } from "@testing-library/react-native";

import { LessonPlanFilters } from "./lesson-plan-filters";

const SUBJECT_FILTERS = [
	{ subject: "História", planCount: 4 },
	{ subject: "Sociologia", planCount: 2 },
];
const SEARCH_LABEL = "Buscar plano de aula";

type FiltersProps = Partial<Parameters<typeof LessonPlanFilters>[0]>;

function renderFilters(props: FiltersProps = {}) {
	return render(
		<LessonPlanFilters
			totalPlanCount={12}
			subjectFilters={SUBJECT_FILTERS}
			selectedSubject={null}
			onSelectSubject={jest.fn()}
			isSearchOpen={false}
			onToggleSearch={jest.fn()}
			searchText=""
			onChangeSearchText={jest.fn()}
			{...props}
		/>,
	);
}

function chip(name: string) {
	return screen.getByRole("button", { name });
}

describe("LessonPlanFilters", () => {
	it("shows the title and the subtitle of the design", async () => {
		await renderFilters();

		expect(
			screen.getByRole("header", { name: "Meus Planos de Aula" }),
		).toBeOnTheScreen();
		expect(
			screen.getByText("Organize, edite e acompanhe suas aulas interativas"),
		).toBeOnTheScreen();
	});

	it("offers Todos with the total and one chip per subject with its count", async () => {
		await renderFilters();

		expect(chip("Todos (12)")).toBeSelected();
		expect(chip("História (4)")).not.toBeSelected();
		expect(chip("Sociologia (2)")).not.toBeSelected();
	});

	it("marks only the chip of the selected subject", async () => {
		await renderFilters({ selectedSubject: "Sociologia" });

		expect(chip("Sociologia (2)")).toBeSelected();
		expect(chip("Todos (12)")).not.toBeSelected();
	});

	it("reports the pressed subject", async () => {
		const onSelectSubject = jest.fn();
		await renderFilters({ onSelectSubject });

		await fireEvent.press(chip("História (4)"));

		expect(onSelectSubject).toHaveBeenCalledWith("História");
	});

	it("reports no subject when Todos is pressed", async () => {
		const onSelectSubject = jest.fn();
		await renderFilters({ selectedSubject: "História", onSelectSubject });

		await fireEvent.press(chip("Todos (12)"));

		expect(onSelectSubject).toHaveBeenCalledWith(null);
	});

	it("shows only Todos when there is no subject", async () => {
		await renderFilters({ totalPlanCount: 0, subjectFilters: [] });

		expect(chip("Todos (0)")).toBeSelected();
		expect(screen.getAllByRole("button", { selected: true })).toHaveLength(1);
	});

	it("keeps the search field closed until the magnifier is pressed", async () => {
		const onToggleSearch = jest.fn();
		await renderFilters({ onToggleSearch });
		expect(screen.queryByLabelText(SEARCH_LABEL, { exact: true })).toBe(
			screen.getByRole("button", { name: SEARCH_LABEL }),
		);

		await fireEvent.press(screen.getByRole("button", { name: SEARCH_LABEL }));

		expect(onToggleSearch).toHaveBeenCalledTimes(1);
	});

	it("shows the search field with the typed text when the search is open", async () => {
		const onChangeSearchText = jest.fn();
		await renderFilters({
			isSearchOpen: true,
			searchText: "guerra",
			onChangeSearchText,
		});

		await fireEvent.changeText(screen.getByDisplayValue("guerra"), "vargas");

		expect(onChangeSearchText).toHaveBeenCalledWith("vargas");
		expect(
			screen.getByRole("button", { name: "Fechar busca" }),
		).toBeOnTheScreen();
	});
});
