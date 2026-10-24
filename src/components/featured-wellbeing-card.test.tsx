import { act, fireEvent, render, screen } from "@testing-library/react-native";

import {
	currentVideoPlayer,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";

import {
	FEATURED_LABEL,
	FeaturedWellbeingCard,
} from "./featured-wellbeing-card";

const IMAGE_URL = "http://192.168.0.10:8000/media/wellbeing/respire.jpg";
const VIDEO_URL = "http://192.168.0.10:8000/media/wellbeing/respire.mp4";
const IMAGE_TEST_ID = "expo-image";
const FIVE_MINUTES = 300;

type CardProps = Parameters<typeof FeaturedWellbeingCard>[0];

async function renderCard(overrides: Partial<CardProps> = {}) {
	const onPress = jest.fn();
	await render(
		<FeaturedWellbeingCard
			title="Respire"
			categoryName="Saúde mental"
			videoUrl={VIDEO_URL}
			imageUrl={IMAGE_URL}
			onPress={onPress}
			{...overrides}
		/>,
	);
	return { onPress };
}

async function loadVideo(duration = FIVE_MINUTES) {
	await act(async () => currentVideoPlayer().emit("sourceLoad", { duration }));
}

function playIcon() {
	// O círculo do play é decorativo: o card inteiro já é o link.
	return screen.queryByTestId("featured-play", { includeHiddenElements: true });
}

describe("FeaturedWellbeingCard", () => {
	beforeEach(() => {
		resetVideoPlayers();
	});

	it("shows the title, the duration read from the video and the category over the image", async () => {
		await renderCard();
		await loadVideo();

		expect(screen.getByText("Respire")).toBeOnTheScreen();
		expect(screen.getByText("5 min")).toBeOnTheScreen();
		expect(screen.getByText("Saúde mental")).toBeOnTheScreen();
		expect(
			screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
		).toHaveProp("source", IMAGE_URL);
	});

	it("reads the duration from the video of the module, without playing it", async () => {
		await renderCard();

		expect(currentVideoPlayer().source).toBe(VIDEO_URL);
		expect(currentVideoPlayer().play).not.toHaveBeenCalled();
	});

	it("shows only the duration on its line, without a content type", async () => {
		await renderCard();
		await loadVideo();

		expect(screen.queryByText(/–/)).toBeNull();
	});

	it("is a single link that reads everything written on it", async () => {
		await renderCard();
		await loadVideo();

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

	it("shows the play button, but no duration, until the video loads", async () => {
		await renderCard();

		expect(screen.queryByText("5 min")).toBeNull();
		expect(playIcon()).toBeOnTheScreen();
		expect(
			screen.getByRole("link", {
				name: `${FEATURED_LABEL}, Respire, Saúde mental`,
			}),
		).toBeOnTheScreen();
	});

	it("keeps the play button without the duration when the video does not load", async () => {
		await renderCard();
		await act(async () =>
			currentVideoPlayer().emit("statusChange", { status: "error" }),
		);

		expect(screen.queryByText(/min$/)).toBeNull();
		expect(playIcon()).toBeOnTheScreen();
	});

	it("leaves the duration and the play button out without a video", async () => {
		await renderCard({ videoUrl: null });

		expect(screen.queryByText(/min$/)).toBeNull();
		expect(playIcon()).toBeNull();
		expect(
			screen.getByRole("link", {
				name: `${FEATURED_LABEL}, Respire, Saúde mental`,
			}),
		).toBeOnTheScreen();
	});

	it("leaves the category out, on the screen and in the name, when it is not shown by the app", async () => {
		await renderCard({ categoryName: null });
		await loadVideo();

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
