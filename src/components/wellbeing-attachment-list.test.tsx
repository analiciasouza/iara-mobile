import { fireEvent, render, screen } from "@testing-library/react-native";

import type { WellbeingMedia } from "@/api/wellbeing";
import { EXTRA_IMAGE, PDF, VIDEO } from "@/test-support/wellbeing-fixtures";

import { WellbeingAttachmentList } from "./wellbeing-attachment-list";

const VIDEO_LABEL = "Vídeo – 5 min";
const PDF_LABEL = "Material de apoio – PDF";
const IMAGE_TEST_ID = "expo-image";

async function renderList(attachments: WellbeingMedia[]) {
	const onVideoPress = jest.fn();
	const onPdfPress = jest.fn();
	await render(
		<WellbeingAttachmentList
			attachments={attachments}
			onVideoPress={onVideoPress}
			onPdfPress={onPdfPress}
		/>,
	);
	return { onVideoPress, onPdfPress };
}

describe("WellbeingAttachmentList", () => {
	it("lists the video and the PDF with the labels of the design", async () => {
		await renderList([VIDEO, PDF]);

		expect(screen.getByText(VIDEO_LABEL)).toBeOnTheScreen();
		expect(screen.getByText(PDF_LABEL)).toBeOnTheScreen();
		expect(screen.getAllByRole("link")).toHaveLength(2);
	});

	it("adds the caption to the name the screen reader gets", async () => {
		await renderList([VIDEO, PDF]);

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

		expect(screen.getByRole("link", { name: VIDEO_LABEL })).toBeOnTheScreen();
		expect(screen.getByRole("link", { name: PDF_LABEL })).toBeOnTheScreen();
	});

	it("tells the screen which video was pressed", async () => {
		const { onVideoPress, onPdfPress } = await renderList([VIDEO, PDF]);

		await fireEvent.press(screen.getByText(VIDEO_LABEL));

		expect(onVideoPress).toHaveBeenCalledWith(VIDEO);
		expect(onPdfPress).not.toHaveBeenCalled();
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

		const labels = screen
			.getAllByRole("link")
			.map((row) => row.props.accessibilityLabel);

		expect(labels).toEqual([
			`${PDF_LABEL}: ${PDF.caption}`,
			`${VIDEO_LABEL}: ${VIDEO.caption}`,
		]);
	});
});
