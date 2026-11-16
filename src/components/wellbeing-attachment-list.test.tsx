import { act, fireEvent, render, screen } from "@testing-library/react-native";

import type { WellbeingMedia } from "@/api/wellbeing";
import type { WellbeingLink } from "@/lib/wellbeing-link";
import {
	createdVideoPlayers,
	resetVideoPlayers,
} from "@/test-support/video-player-mock";
import { EXTRA_IMAGE, PDF, VIDEO } from "@/test-support/wellbeing-fixtures";

import {
	LINK_ROW_HINT,
	WellbeingAttachmentList,
} from "./wellbeing-attachment-list";

const LINK: WellbeingLink = {
	url: "https://www.youtube.com/watch?v=abc123",
	title: "Meditação guiada de 10 minutos",
	domain: "youtube.com",
};

const VIDEO_LABEL = "Vídeo – 5 min";
const VIDEO_LABEL_WITHOUT_DURATION = "Vídeo";
const FIVE_MINUTES = 300;
const OTHER_VIDEO: WellbeingMedia = {
	...VIDEO,
	id: "aa000000-0000-4000-8000-000000000009",
	file: "http://192.168.0.10:8000/media/wellbeing/alongue.mp4",
	caption: "Alongamento",
};

async function loadVideos(durations: number[]) {
	await act(async () => {
		createdVideoPlayers().forEach((player, index) => {
			player.emit("sourceLoad", { duration: durations[index] });
		});
	});
}
const PDF_LABEL = "Material de apoio – PDF";
const IMAGE_TEST_ID = "expo-image";

async function renderList(
	attachments: WellbeingMedia[],
	link: WellbeingLink | null = null,
) {
	const onVideoPress = jest.fn();
	const onPdfPress = jest.fn();
	const onLinkPress = jest.fn();
	await render(
		<WellbeingAttachmentList
			attachments={attachments}
			onVideoPress={onVideoPress}
			onPdfPress={onPdfPress}
			link={link}
			onLinkPress={onLinkPress}
		/>,
	);
	return { onVideoPress, onPdfPress, onLinkPress };
}

describe("WellbeingAttachmentList", () => {
	beforeEach(() => {
		resetVideoPlayers();
	});

	it("lists the video and the PDF with the labels of the design", async () => {
		await renderList([VIDEO, PDF]);
		await loadVideos([FIVE_MINUTES]);

		expect(screen.getByText(VIDEO_LABEL)).toBeOnTheScreen();
		expect(screen.getByText(PDF_LABEL)).toBeOnTheScreen();
		expect(screen.getAllByRole("link")).toHaveLength(2);
	});

	it("adds the caption to the name the screen reader gets", async () => {
		await renderList([VIDEO, PDF]);
		await loadVideos([FIVE_MINUTES]);

		expect(
			screen.getByRole("link", { name: `${VIDEO_LABEL}: ${VIDEO.caption}` }),
		).toBeOnTheScreen();
		expect(
			screen.getByRole("link", { name: `${PDF_LABEL}: ${PDF.caption}` }),
		).toBeOnTheScreen();
	});

	it("names the row by its label alone when the media has no caption", async () => {
		await renderList([
			{ ...VIDEO, caption: "" },
			{ ...PDF, caption: "" },
		]);
		await loadVideos([FIVE_MINUTES]);

		expect(screen.getByRole("link", { name: VIDEO_LABEL })).toBeOnTheScreen();
		expect(screen.getByRole("link", { name: PDF_LABEL })).toBeOnTheScreen();
	});

	it("tells the screen which video was pressed", async () => {
		const { onVideoPress, onPdfPress } = await renderList([VIDEO, PDF]);
		await loadVideos([FIVE_MINUTES]);

		await fireEvent.press(screen.getByText(VIDEO_LABEL));

		expect(onVideoPress).toHaveBeenCalledWith(VIDEO);
		expect(onPdfPress).not.toHaveBeenCalled();
	});

	it("reads the duration of each video from its own file, without playing it", async () => {
		await renderList([VIDEO, OTHER_VIDEO]);

		expect(createdVideoPlayers().map((player) => player.source)).toEqual([
			VIDEO.file,
			OTHER_VIDEO.file,
		]);
		await loadVideos([FIVE_MINUTES, 45]);

		expect(screen.getByText(VIDEO_LABEL)).toBeOnTheScreen();
		expect(screen.getByText("Vídeo – 45 s")).toBeOnTheScreen();
		expect(createdVideoPlayers().every((player) => player.muted)).toBe(true);
		expect(
			createdVideoPlayers().some((player) => player.play.mock.calls.length > 0),
		).toBe(false);
	});

	it("shows the row without the duration until the video loads", async () => {
		await renderList([VIDEO]);

		expect(screen.getByText(VIDEO_LABEL_WITHOUT_DURATION)).toBeOnTheScreen();
		expect(
			screen.getByRole("link", {
				name: `${VIDEO_LABEL_WITHOUT_DURATION}: ${VIDEO.caption}`,
			}),
		).toBeOnTheScreen();
	});

	it("keeps the row without the duration when the video does not load", async () => {
		const { onVideoPress } = await renderList([VIDEO]);
		await act(async () =>
			createdVideoPlayers()[0].emit("statusChange", { status: "error" }),
		);

		await fireEvent.press(screen.getByText(VIDEO_LABEL_WITHOUT_DURATION));

		expect(onVideoPress).toHaveBeenCalledWith(VIDEO);
	});

	it("creates no player for a PDF or an image", async () => {
		await renderList([PDF, EXTRA_IMAGE]);

		expect(createdVideoPlayers()).toHaveLength(0);
	});

	it("tells the screen which PDF was pressed", async () => {
		const { onVideoPress, onPdfPress } = await renderList([VIDEO, PDF]);

		await fireEvent.press(screen.getByText(PDF_LABEL));

		expect(onPdfPress).toHaveBeenCalledWith(PDF);
		expect(onVideoPress).not.toHaveBeenCalled();
	});

	it("shows the other images in place, with the caption below, and nothing to press", async () => {
		await renderList([EXTRA_IMAGE]);

		expect(screen.getByRole("image", { name: EXTRA_IMAGE.caption })).toHaveProp(
			"source",
			EXTRA_IMAGE.file,
		);
		expect(screen.getByText(EXTRA_IMAGE.caption)).toBeOnTheScreen();
		expect(screen.queryByRole("link")).toBeNull();
	});

	it("shows an image without caption with no caption line", async () => {
		await renderList([{ ...EXTRA_IMAGE, caption: "" }]);

		expect(
			screen.getByTestId(IMAGE_TEST_ID, { includeHiddenElements: true }),
		).toHaveProp("source", EXTRA_IMAGE.file);
		expect(screen.queryByText(EXTRA_IMAGE.caption)).toBeNull();
	});

	it("keeps the order it receives", async () => {
		await renderList([PDF, VIDEO]);
		await loadVideos([FIVE_MINUTES]);

		const labels = screen
			.getAllByRole("link")
			.map((row) => row.props.accessibilityLabel);

		expect(labels).toEqual([
			`${PDF_LABEL}: ${PDF.caption}`,
			`${VIDEO_LABEL}: ${VIDEO.caption}`,
		]);
	});

	describe("link", () => {
		it("shows the link after the media, with its title and domain", async () => {
			await renderList([PDF], LINK);

			const labels = screen
				.getAllByRole("link")
				.map((row) => row.props.accessibilityLabel);

			expect(labels).toEqual([`${PDF_LABEL}: ${PDF.caption}`, LINK.title]);
			expect(screen.getByText(LINK.domain)).toBeOnTheScreen();
		});

		it("says the link opens in the browser", async () => {
			await renderList([], LINK);

			expect(screen.getByRole("link", { name: LINK.title })).toHaveProp(
				"accessibilityHint",
				LINK_ROW_HINT,
			);
		});

		it("tells the screen which link was pressed", async () => {
			const { onLinkPress, onPdfPress } = await renderList([PDF], LINK);

			await fireEvent.press(screen.getByRole("link", { name: LINK.title }));

			expect(onLinkPress).toHaveBeenCalledWith(LINK);
			expect(onPdfPress).not.toHaveBeenCalled();
		});

		it("shows no link row when the module has no link", async () => {
			await renderList([PDF]);

			expect(screen.getAllByRole("link")).toHaveLength(1);
			expect(screen.queryByText(LINK.domain)).toBeNull();
		});
	});
});
