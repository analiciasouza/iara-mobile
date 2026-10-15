import { fireEvent, render, screen } from "@testing-library/react-native";

import { Colors } from "@/constants/theme";
import { READING } from "@/test-support/activity-fixtures";
import { freezeDateAt, instantAt } from "@/test-support/lesson-fixtures";

import { ActivityItem } from "./activity-item";

type ItemProps = Partial<Parameters<typeof ActivityItem>[0]>;

const LESSON_TEXT = "História – 2º Médio A • Sala 3";

function renderItem(props: ItemProps = {}) {
	return render(
		<ActivityItem
			title={READING.title}
			lessonText={LESSON_TEXT}
			startsAt={READING.starts_at}
			isDone={false}
			onPress={jest.fn()}
			{...props}
		/>,
	);
}

function item() {
	return screen.getByRole("link");
}

// O marcador de concluída é o terceiro elemento da linha: depois do ícone e dos textos, antes da seta.
function statusMarker() {
	const [, , marker] = item().children;
	if (typeof marker === "string") {
		throw new Error("The status marker is missing");
	}
	return marker;
}

describe("ActivityItem", () => {
	beforeEach(() => {
		freezeDateAt();
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("shows the title, the lesson and the day with the local time", async () => {
		await renderItem();

		expect(screen.getByText(READING.title)).toBeOnTheScreen();
		expect(screen.getByText(LESSON_TEXT)).toBeOnTheScreen();
		expect(screen.getByText("Hoje, 10:00")).toBeOnTheScreen();
	});

	it("names tomorrow and shows the date on other days", async () => {
		const { rerender } = await renderItem({ startsAt: instantAt(1, 9, 0) });

		expect(screen.getByText("Amanhã, 09:00")).toBeOnTheScreen();

		await rerender(
			<ActivityItem
				title={READING.title}
				lessonText={LESSON_TEXT}
				startsAt={instantAt(10, 16, 0)}
				isDone={false}
				onPress={jest.fn()}
			/>,
		);

		expect(screen.getByText("24/09/2026, 16:00")).toBeOnTheScreen();
	});

	it("is the light block of the design", async () => {
		await renderItem();

		expect(item()).toHaveProp(
			"className",
			expect.stringContaining("rounded-card bg-surface-form"),
		);
	});

	it("is one link that reads everything it shows, with the status in words", async () => {
		await renderItem();

		expect(
			screen.getByRole("link", {
				name: `${READING.title}, ${LESSON_TEXT}, Hoje, 10:00, Não concluída`,
			}),
		).toBeOnTheScreen();
	});

	it("says it is done, in words and with the marker in the primary color", async () => {
		await renderItem({ isDone: true });

		expect(item()).toHaveProp(
			"accessibilityLabel",
			expect.stringMatching(/, Concluída$/),
		);
		expect(statusMarker()).toHaveProp("stroke", Colors.primary);
	});

	it("draws the marker of a pending activity in the muted color", async () => {
		await renderItem({ isDone: false });

		expect(statusMarker()).toHaveProp("stroke", Colors["text-muted"]);
	});

	it("calls onPress when pressed", async () => {
		const onPress = jest.fn();
		await renderItem({ onPress });

		await fireEvent.press(item());

		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
