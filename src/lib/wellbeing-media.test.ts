import {
	BREATHE,
	COVER_IMAGE,
	EXTRA_IMAGE,
	PDF,
	SLEEP_WELL,
	VIDEO,
} from "@/test-support/wellbeing-fixtures";

import {
	attachmentsOf,
	coverImageOf,
	findMediaOfKind,
	firstMediaOfKind,
} from "./wellbeing-media";

// A API costuma mandar a mídia em ordem; aqui ela vem embaralhada para provar que a regra é
// a `position`, e não a ordem de chegada.
const SHUFFLED = { ...BREATHE, media: [EXTRA_IMAGE, PDF, VIDEO, COVER_IMAGE] };

describe("coverImageOf", () => {
	it("picks the image with the lowest position", () => {
		expect(coverImageOf(SHUFFLED)).toEqual(COVER_IMAGE);
	});

	it("skips videos and PDFs that come before the first image", () => {
		const module = {
			...BREATHE,
			media: [{ ...VIDEO, position: 0 }, EXTRA_IMAGE],
		};

		expect(coverImageOf(module)).toEqual(EXTRA_IMAGE);
	});

	it("is null for a module without images", () => {
		expect(coverImageOf({ ...BREATHE, media: [VIDEO, PDF] })).toBeNull();
		expect(coverImageOf(SLEEP_WELL)).toBeNull();
	});
});

describe("attachmentsOf", () => {
	it("lists videos, PDFs and the other images in position order, without the cover", () => {
		expect(attachmentsOf(SHUFFLED)).toEqual([VIDEO, PDF, EXTRA_IMAGE]);
	});

	it("lists everything when there is no image to be the cover", () => {
		expect(attachmentsOf({ ...BREATHE, media: [PDF, VIDEO] })).toEqual([
			VIDEO,
			PDF,
		]);
	});

	it("is empty for a module without media", () => {
		expect(attachmentsOf(SLEEP_WELL)).toEqual([]);
	});

	it("does not reorder the module it receives", () => {
		attachmentsOf(SHUFFLED);

		expect(SHUFFLED.media).toEqual([EXTRA_IMAGE, PDF, VIDEO, COVER_IMAGE]);
	});
});

describe("firstMediaOfKind", () => {
	it("finds the first media of the kind by position", () => {
		const laterVideo = { ...VIDEO, id: "later-video", position: 9 };

		expect(
			firstMediaOfKind({ ...BREATHE, media: [laterVideo, VIDEO] }, "VIDEO"),
		).toEqual(VIDEO);
	});

	it("is null when the module has no media of the kind", () => {
		expect(firstMediaOfKind(SLEEP_WELL, "VIDEO")).toBeNull();
	});
});

describe("findMediaOfKind", () => {
	it("finds the media by id when it is of the expected kind", () => {
		expect(findMediaOfKind(BREATHE, VIDEO.id, "VIDEO")).toEqual(VIDEO);
		expect(findMediaOfKind(BREATHE, PDF.id, "PDF")).toEqual(PDF);
	});

	it("is null when the id belongs to media of another kind", () => {
		expect(findMediaOfKind(BREATHE, PDF.id, "VIDEO")).toBeNull();
	});

	it("is null when the module does not have the media", () => {
		expect(findMediaOfKind(BREATHE, "unknown-media", "PDF")).toBeNull();
	});
});
