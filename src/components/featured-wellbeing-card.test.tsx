import { fireEvent, render, screen } from "@testing-library/react-native";

import {
	FEATURED_LABEL,
	FeaturedWellbeingCard,
} from "./featured-wellbeing-card";

const IMAGE_URL = "http://192.168.0.10:8000/media/wellbeing/respire.jpg";
const IMAGE_TEST_ID = "expo-image";

type CardProps = Parameters<typeof FeaturedWellbeingCard>[0];

async function renderCard(overrides: Partial<CardProps> = {}) {
	const onPress = jest.fn();
	await render(
		<FeaturedWellbeingCard
			title="Respire"
			categoryName="Saúde mental"
			videoDurationLabel="5 min"
			imageUrl={IMAGE_URL}
			onPress={onPress}
			{...overrides}
		/>,
	);
	return { onPress };
}

describe("FeaturedWellbeingCard", () => {
	it("shows the title, the duration and the category over the image", async () => {
		await renderCard();

		expect(screen.getByText("Respire")).toBeOnTheScreen();
		expect(screen.getByText("5 min")).toBeOnTheScreen();
		expect(screen.getByText("Saúde mental")).toBeOnTheScreen();
		expect(
			screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
		).toHaveProp("source", IMAGE_URL);
	});

	it("is a single link that reads everything written on it", async () => {
		await renderCard();

		expect(
			screen.getByRole("link", {
				name: `${FEATURED_LABEL}, Respire, 5 min, Saúde mental`,
			}),
		).toBeOnTheScreen();
		expect(screen.getAllByRole("link")).toHaveLength(1);
	});

	it("calls the action when pressed", async () => {
		const { onPress } = await renderCard();

		await fireEvent.press(screen.getByRole("link"));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("leaves the duration out, on the screen and in the name, without a video", async () => {
		await renderCard({ videoDurationLabel: null });

		expect(screen.queryByText("5 min")).toBeNull();
		expect(
			screen.getByRole("link", {
				name: `${FEATURED_LABEL}, Respire, Saúde mental`,
			}),
		).toBeOnTheScreen();
	});

	it("leaves the category out, on the screen and in the name, when it is not shown by the app", async () => {
		await renderCard({ categoryName: null });

		expect(screen.queryByText("Saúde mental")).toBeNull();
		expect(
			screen.getByRole("link", { name: `${FEATURED_LABEL}, Respire, 5 min` }),
		).toBeOnTheScreen();
	});

	it("keeps the light text readable on a dark placeholder when there is no image", async () => {
		await renderCard({ imageUrl: null });

		const title = screen.getByText("Respire");

		expect(screen.queryByTestId(IMAGE_TEST_ID)).toBeNull();
		expect(String(title.props.className).split(" ")).toContain(
			"text-on-primary",
		);
	});
});
