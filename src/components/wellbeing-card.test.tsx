import { fireEvent, render, screen } from "@testing-library/react-native";

import { READ_MORE_LABEL, WellbeingCard } from "./wellbeing-card";
import { UNAVAILABLE_IMAGE_LABEL } from "./wellbeing-cover";

const IMAGE_URL = "http://192.168.0.10:8000/media/wellbeing/equilibrio.jpg";
const IMAGE_TEST_ID = "expo-image";
const SUMMARY = "Encontre o equilíbrio entre corpo e mente.";

type CardProps = Parameters<typeof WellbeingCard>[0];

async function renderCard(overrides: Partial<CardProps> = {}) {
	const onPress = jest.fn();
	await render(
		<WellbeingCard
			title="Equilíbrio"
			categoryName="Qualidade de vida"
			summary={SUMMARY}
			imageUrl={IMAGE_URL}
			onPress={onPress}
			{...overrides}
		/>,
	);
	return { onPress };
}

describe("WellbeingCard", () => {
	it("shows the title, the image, the category tag, the summary and the link", async () => {
		await renderCard();

		expect(screen.getByText("Equilíbrio")).toBeOnTheScreen();
		expect(
			screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
		).toHaveProp("source", IMAGE_URL);
		expect(screen.getByText("Qualidade de vida")).toBeOnTheScreen();
		expect(screen.getByText(SUMMARY)).toBeOnTheScreen();
		expect(screen.getByText(READ_MORE_LABEL)).toBeOnTheScreen();
	});

	it("is a single link named after everything written on the card", async () => {
		await renderCard();

		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(
			screen.getByRole("link", {
				name: `Equilíbrio, Qualidade de vida, ${SUMMARY}, Leia Mais`,
			}),
		).toBeOnTheScreen();
		expect(screen.queryByRole("button")).toBeNull();
	});

	it("leaves out of the name what the card does not draw", async () => {
		await renderCard({ categoryName: null, summary: "" });

		expect(
			screen.getByRole("link", { name: "Equilíbrio, Leia Mais" }),
		).toBeOnTheScreen();
	});

	it("calls the action once when the card itself is pressed", async () => {
		const { onPress } = await renderCard();

		await fireEvent.press(screen.getByRole("link"));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it.each([
		{ place: "the title", text: "Equilíbrio" },
		{ place: "the category", text: "Qualidade de vida" },
		{ place: "the summary", text: SUMMARY },
	])("calls the action once when $place is pressed", async ({ text }) => {
		const { onPress } = await renderCard();

		await fireEvent.press(screen.getByText(text));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("calls the action only once when Leia Mais is pressed", async () => {
		const { onPress } = await renderCard();

		await fireEvent.press(screen.getByText(READ_MORE_LABEL));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("does not announce the failed image apart from the card", async () => {
		await renderCard();

		await fireEvent(
			screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
			"error",
		);

		expect(screen.queryByRole("image")).toBeNull();
		expect(
			screen.queryByRole("image", {
				includeHiddenElements: true,
				name: UNAVAILABLE_IMAGE_LABEL,
			}),
		).toBeOnTheScreen();
		expect(screen.getAllByRole("link")).toHaveLength(1);
	});

	it("draws no summary line when the summary is empty", async () => {
		await renderCard({ summary: "" });

		expect(screen.queryByText(SUMMARY)).toBeNull();
		expect(screen.getByText("Equilíbrio")).toBeOnTheScreen();
	});

	it("draws no tag when the category is not shown by the app", async () => {
		await renderCard({ categoryName: null });

		expect(screen.queryByText("Qualidade de vida")).toBeNull();
	});

	it("keeps its place for the image when the content has none", async () => {
		await renderCard({ imageUrl: null });

		expect(screen.queryByTestId(IMAGE_TEST_ID)).toBeNull();
		expect(screen.getByRole("link")).toBeOnTheScreen();
	});
});
