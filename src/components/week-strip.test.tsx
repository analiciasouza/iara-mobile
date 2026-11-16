import {
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react-native";

import { WeekStrip } from "./week-strip";

// Quarta-feira, 16 de setembro de 2026: a semana vai de 14 (segunda) a 20 (domingo).
const WEDNESDAY = new Date(2026, 8, 16);
const NEXT_WEEK = new Date(2026, 8, 23);
// Semana que atravessa o mês: de 28 de setembro a 4 de outubro.
const MONTH_CROSSING_WEEK = new Date(2026, 9, 1);

const FRIDAY = new Date(2026, 8, 18);

const WEEK_LABEL = "Semana de 14 de setembro a 20 de setembro";
const TODAY_LABEL = "Hoje, Quarta-feira, 16 de setembro";
const FRIDAY_LABEL = "Sexta-feira, 18 de setembro";

type StripOptions = {
	week?: Date;
	today?: Date;
	selectedDay?: Date;
	onSelectDay?: (day: Date) => void;
};

async function renderStrip({
	week = WEDNESDAY,
	today = WEDNESDAY,
	selectedDay = today,
	onSelectDay = jest.fn(),
}: StripOptions = {}) {
	await render(
		<WeekStrip
			week={week}
			today={today}
			selectedDay={selectedDay}
			onSelectDay={onSelectDay}
		/>,
	);
}

function week(name = WEEK_LABEL) {
	return screen.getByLabelText(name);
}

function daysOf(name = WEEK_LABEL) {
	return within(week(name)).getAllByLabelText(/, \d+ de /);
}

function dayLabels(name = WEEK_LABEL) {
	return daysOf(name).map((day) => String(day.props.accessibilityLabel));
}

function classesOf(label: string) {
	return String(screen.getByLabelText(label).props.className).split(" ");
}

describe("WeekStrip", () => {
	it("tells the screen reader which week it shows", async () => {
		await renderStrip();

		expect(week()).toBeOnTheScreen();
	});

	it("lists the seven days from Monday to Sunday, naming today in text", async () => {
		await renderStrip();

		expect(dayLabels()).toEqual([
			"Segunda-feira, 14 de setembro",
			"Terça-feira, 15 de setembro",
			"Hoje, Quarta-feira, 16 de setembro",
			"Quinta-feira, 17 de setembro",
			"Sexta-feira, 18 de setembro",
			"Sábado, 19 de setembro",
			"Domingo, 20 de setembro",
		]);
	});

	it("marks only the selected day as selected, today by default", async () => {
		await renderStrip();

		const selected = daysOf().filter(
			(day) => day.props.accessibilityState?.selected === true,
		);

		expect(selected).toHaveLength(1);
		expect(screen.getByLabelText(TODAY_LABEL)).toBeSelected();
		expect(
			screen.getByLabelText("Terça-feira, 15 de setembro"),
		).not.toBeSelected();
	});

	it("selects another day, keeping today named in text", async () => {
		await renderStrip({ selectedDay: FRIDAY });

		expect(screen.getByRole("button", { name: FRIDAY_LABEL })).toBeSelected();
		expect(
			screen.getByRole("button", { name: TODAY_LABEL }),
		).not.toBeSelected();
	});

	it("paints the selected day in the dark highlight and the other days in mint", async () => {
		await renderStrip({ selectedDay: FRIDAY });

		expect(classesOf(FRIDAY_LABEL)).toEqual(
			expect.arrayContaining(["bg-primary-dark", "border-primary-dark"]),
		);
		expect(classesOf("Quinta-feira, 17 de setembro")).toEqual(
			expect.arrayContaining(["bg-surface-mint", "border-surface-mint"]),
		);
	});

	it("marks today with a dark border when it is not selected", async () => {
		await renderStrip({ selectedDay: FRIDAY });

		expect(classesOf(TODAY_LABEL)).toEqual(
			expect.arrayContaining(["bg-surface-mint", "border-primary-dark"]),
		);
	});

	it("tells which day was pressed", async () => {
		const onSelectDay = jest.fn();
		await renderStrip({ onSelectDay });

		await fireEvent.press(screen.getByRole("button", { name: FRIDAY_LABEL }));

		expect(onSelectDay).toHaveBeenCalledTimes(1);
		expect(onSelectDay).toHaveBeenCalledWith(FRIDAY);
	});

	it("gives each day a touch area at least 44pt high", async () => {
		await renderStrip();

		for (const day of daysOf()) {
			expect(String(day.props.className).split(" ")).toContain("min-h-touch");
		}
	});

	it("shows the weekday abbreviation and the day of the month in each pill", async () => {
		await renderStrip();

		const today = screen.getByLabelText(TODAY_LABEL);

		expect(within(today).getByText("QUA")).toBeOnTheScreen();
		expect(within(today).getByText("16")).toBeOnTheScreen();
		expect(
			within(screen.getByLabelText("Sábado, 19 de setembro")).getByText("SAB"),
		).toBeOnTheScreen();
	});

	it("hides the repeated row of abbreviations from the screen reader", async () => {
		await renderStrip();

		// Cada abreviação aparece na linha de cima e na pílula; só a da pílula é acessível.
		expect(screen.getAllByText("SEG")).toHaveLength(1);
		expect(
			screen.getAllByText("SEG", { includeHiddenElements: true }),
		).toHaveLength(2);
	});

	it("names no day as today when today is outside the week shown", async () => {
		await renderStrip({ week: NEXT_WEEK, selectedDay: NEXT_WEEK });

		const nextWeekLabel = "Semana de 21 de setembro a 27 de setembro";

		expect(dayLabels(nextWeekLabel)).toHaveLength(7);
		expect(
			dayLabels(nextWeekLabel).some((label) => label.startsWith("Hoje")),
		).toBe(false);
	});

	it("follows a week that crosses into the next month", async () => {
		await renderStrip({
			week: MONTH_CROSSING_WEEK,
			today: MONTH_CROSSING_WEEK,
		});

		const label = "Semana de 28 de setembro a 4 de outubro";

		expect(dayLabels(label)).toEqual([
			"Segunda-feira, 28 de setembro",
			"Terça-feira, 29 de setembro",
			"Quarta-feira, 30 de setembro",
			"Hoje, Quinta-feira, 1 de outubro",
			"Sexta-feira, 2 de outubro",
			"Sábado, 3 de outubro",
			"Domingo, 4 de outubro",
		]);
	});
});
