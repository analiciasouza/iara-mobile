import { fireEvent, render, screen } from "@testing-library/react-native";

import {
	freezeDateAt,
	instantAt,
	PHILOSOPHY,
} from "@/test-support/lesson-fixtures";

import { LessonCard } from "./lesson-card";

type CardProps = Partial<Parameters<typeof LessonCard>[0]>;

function renderCard(props: CardProps = {}) {
	return render(
		<LessonCard
			subject={PHILOSOPHY.subject}
			classGroupAndRoom="3º Médio B • Sala 14"
			topic="Ética e Cidadania"
			startsAt={PHILOSOPHY.starts_at}
			endsAt={PHILOSOPHY.ends_at}
			isCanceled={false}
			onPress={jest.fn()}
			{...props}
		/>,
	);
}

function card() {
	return screen.getByRole("link");
}

describe("LessonCard", () => {
	beforeEach(() => {
		freezeDateAt();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("shows subject, class, topic, day and time of the lesson", async () => {
		await renderCard();

		expect(screen.getByText("Filosofia")).toBeOnTheScreen();
		expect(screen.getByText("3º Médio B • Sala 14")).toBeOnTheScreen();
		expect(screen.getByText("Ética e Cidadania")).toBeOnTheScreen();
		expect(screen.getByText("• Hoje, 14 de setembro")).toBeOnTheScreen();
		expect(screen.getByText("07:30 - 09:10")).toBeOnTheScreen();
	});

	it("is the mint card of the design", async () => {
		await renderCard();

		expect(card()).toHaveProp(
			"className",
			expect.stringContaining("rounded-card bg-surface-mint"),
		);
	});

	it("names tomorrow", async () => {
		await renderCard({
			startsAt: instantAt(1, 7, 30),
			endsAt: instantAt(1, 9, 10),
		});

		expect(screen.getByText("• Amanhã, 15 de setembro")).toBeOnTheScreen();
	});

	it("names the weekday on the other days", async () => {
		await renderCard({
			startsAt: instantAt(4, 13, 0),
			endsAt: instantAt(4, 13, 50),
		});

		expect(screen.getByText("• Sexta-feira, 18 de setembro")).toBeOnTheScreen();
		expect(screen.getByText("13:00 - 13:50")).toBeOnTheScreen();
	});

	it("keeps a lesson that starts just before midnight on its own day", async () => {
		await renderCard({
			startsAt: instantAt(0, 23, 30),
			endsAt: instantAt(1, 0, 20),
		});

		expect(screen.getByText("• Hoje, 14 de setembro")).toBeOnTheScreen();
		expect(screen.getByText("23:30 - 00:20")).toBeOnTheScreen();
	});

	it("has no chip when the lesson has no topic", async () => {
		await renderCard({ topic: null });

		expect(screen.queryByText("Ética e Cidadania")).toBeNull();
		expect(card()).toHaveProp(
			"accessibilityLabel",
			"Filosofia, 3º Médio B • Sala 14, Hoje, 14 de setembro, 07:30 - 09:10",
		);
	});

	it("does not draw an empty class line", async () => {
		await renderCard({ classGroupAndRoom: "", topic: null });

		expect(card()).toHaveProp(
			"accessibilityLabel",
			"Filosofia, Hoje, 14 de setembro, 07:30 - 09:10",
		);
	});

	it("has no canceled mark on a lesson that is not canceled", async () => {
		await renderCard();

		expect(screen.queryByText("Cancelada")).toBeNull();
	});

	it("marks a canceled lesson with text, not only with color", async () => {
		await renderCard({ isCanceled: true });

		expect(screen.getByText("Cancelada")).toBeOnTheScreen();
		expect(screen.getByText("Cancelada").parent).toHaveProp(
			"className",
			expect.stringContaining("bg-status-error"),
		);
	});

	it("is a single link that reads everything it shows", async () => {
		await renderCard({ isCanceled: true });

		expect(
			screen.getByRole("link", {
				name: "Filosofia, 3º Médio B • Sala 14, Ética e Cidadania, Cancelada, Hoje, 14 de setembro, 07:30 - 09:10",
			}),
		).toBeOnTheScreen();
	});

	it("calls the action when pressed", async () => {
		const onPress = jest.fn();
		await renderCard({ onPress });

		await fireEvent.press(card());

		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
