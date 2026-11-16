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
	coverOf,
	coverUrlOf,
	findMediaOfKind,
	firstMediaOfKind,
} from "./wellbeing-media";

const COVER_URL =
	"http://192.168.0.10:8000/media/wellbeing/covers/2026/11/capa.jpg";
const WITH_COVER = { ...BREATHE, cover: COVER_URL };

// A API costuma mandar a mídia em ordem; aqui ela vem embaralhada para provar que a regra é
// a `position`, e não a ordem de chegada.
const SHUFFLED = { ...BREATHE, media: [EXTRA_IMAGE, PDF, VIDEO, COVER_IMAGE] };

describe("coverOf", () => {
	it("uses the cover field when the module has one, as a decorative image", () => {
		expect(coverOf(WITH_COVER)).toEqual({ url: COVER_URL, description: "" });
	});

	it("falls back to the image with the lowest position, with its caption", () => {
		expect(coverOf(SHUFFLED)).toEqual({
			url: COVER_IMAGE.file,
			description: COVER_IMAGE.caption,
		});
	});

	it("treats an empty cover like no cover", () => {
		expect(coverOf({ ...SHUFFLED, cover: "" })?.url).toBe(COVER_IMAGE.file);
	});

	it("falls back to the first image for a module cached before the cover field existed", () => {
		const { cover: _cover, ...cachedBeforeCover } = BREATHE;

		expect(
			coverOf(cachedBeforeCover as typeof BREATHE)?.url, // forma antiga gravada no cache, sem o campo
		).toBe(COVER_IMAGE.file);
	});

	it("skips videos and PDFs that come before the first image", () => {
		const module = {
			...BREATHE,
			media: [{ ...VIDEO, position: 0 }, EXTRA_IMAGE],
		};

		expect(coverOf(module)?.url).toBe(EXTRA_IMAGE.file);
	});

	it("is null for a module without cover and without images", () => {
		expect(coverOf({ ...BREATHE, media: [VIDEO, PDF] })).toBeNull();
		expect(coverOf(SLEEP_WELL)).toBeNull();
	});
});

describe("coverUrlOf", () => {
	it("is the URL of the cover", () => {
		expect(coverUrlOf(WITH_COVER)).toBe(COVER_URL);
		expect(coverUrlOf(BREATHE)).toBe(COVER_IMAGE.file);
	});

	it("is null for a module without cover", () => {
		expect(coverUrlOf(SLEEP_WELL)).toBeNull();
	});
});

describe("attachmentsOf", () => {
	it("lists videos, PDFs and the other images in position order, without the cover", () => {
		expect(attachmentsOf(SHUFFLED)).toEqual([VIDEO, PDF, EXTRA_IMAGE]);
	});

	it("lists every image as an attachment when the cover comes from the cover field", () => {
		expect(attachmentsOf({ ...SHUFFLED, cover: COVER_URL })).toEqual([
			COVER_IMAGE,
			VIDEO,
			PDF,
			EXTRA_IMAGE,
		]);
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
