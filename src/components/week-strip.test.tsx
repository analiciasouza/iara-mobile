import {
	fireEvent,
	render,
	screen,
	within,
} from "@testing-library/react-native";

import { Spacing } from "@/constants/theme";

import { WeekStrip } from "./week-strip";

// Quarta-feira, 16 de setembro de 2026: a semana vai de 14 (segunda) a 20 (domingo).
const WEDNESDAY = new Date(2026, 8, 16);
const NEXT_WEEK = new Date(2026, 8, 23);
// Semana que atravessa o mês: de 28 de setembro a 4 de outubro.
const MONTH_CROSSING_WEEK = new Date(2026, 9, 1);

const WEEK_LABEL = "Semana de 14 de setembro a 20 de setembro";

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
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		expect(week()).toBeOnTheScreen();
	});

	it("lists the seven days from Monday to Sunday, naming today in text", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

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

	it("marks only today as selected", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		const selected = daysOf().filter(
			(day) => day.props.accessibilityState?.selected === true,
		);

		expect(selected).toHaveLength(1);
		expect(
			screen.getByLabelText("Hoje, Quarta-feira, 16 de setembro"),
		).toBeSelected();
		expect(
			screen.getByLabelText("Terça-feira, 15 de setembro"),
		).not.toBeSelected();
	});

	it("paints today in the dark highlight and the other days in mint", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		expect(classesOf("Hoje, Quarta-feira, 16 de setembro")).toContain(
			"bg-primary-dark",
		);
		expect(classesOf("Quinta-feira, 17 de setembro")).toContain(
			"bg-surface-mint",
		);
	});

	it("shows the weekday abbreviation and the day of the month in each pill", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		const today = screen.getByLabelText("Hoje, Quarta-feira, 16 de setembro");

		expect(within(today).getByText("QUA")).toBeOnTheScreen();
		expect(within(today).getByText("16")).toBeOnTheScreen();
		expect(
			within(screen.getByLabelText("Sábado, 19 de setembro")).getByText("SAB"),
		).toBeOnTheScreen();
	});

	it("hides the repeated row of abbreviations from the screen reader", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		// Cada abreviação aparece na linha de cima e na pílula; só a da pílula é acessível.
		expect(screen.getAllByText("SEG")).toHaveLength(1);
		expect(
			screen.getAllByText("SEG", { includeHiddenElements: true }),
		).toHaveLength(2);
	});

	it("highlights no day when today is outside the week shown", async () => {
		await render(
			<WeekStrip week={NEXT_WEEK} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		const nextWeekLabel = "Semana de 21 de setembro a 27 de setembro";

		expect(dayLabels(nextWeekLabel)).toHaveLength(7);
		expect(
			dayLabels(nextWeekLabel).some((label) => label.startsWith("Hoje")),
		).toBe(false);
	});

	it("follows a week that crosses into the next month", async () => {
		await render(
			<WeekStrip
				week={MONTH_CROSSING_WEEK}
				today={MONTH_CROSSING_WEEK}
				onDayPress={jest.fn()}
			/>,
		);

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

	it("makes each day a button named by its date", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		expect(
			screen.getByRole("button", { name: "Sexta-feira, 18 de setembro" }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("button", {
				name: "Hoje, Quarta-feira, 16 de setembro",
			}),
		).toBeSelected();
	});

	it("hands the pressed day, at midnight of the local clock, to the screen", async () => {
		const onDayPress = jest.fn();
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={onDayPress} />,
		);

		await fireEvent.press(
			screen.getByRole("button", { name: "Sexta-feira, 18 de setembro" }),
		);

		expect(onDayPress).toHaveBeenCalledTimes(1);
		expect(onDayPress).toHaveBeenCalledWith(new Date(2026, 8, 18));
	});

	it("widens the touch area of each day into half of the gap to its neighbors", async () => {
		await render(
			<WeekStrip week={WEDNESDAY} today={WEDNESDAY} onDayPress={jest.fn()} />,
		);

		expect(
			screen.getByRole("button", { name: "Sábado, 19 de setembro" }),
		).toHaveProp("hitSlop", { left: Spacing.half, right: Spacing.half });
	});
});
