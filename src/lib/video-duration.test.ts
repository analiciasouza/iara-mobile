import { knownVideoDuration, videoDurationLabel } from "./video-duration";

describe("videoDurationLabel", () => {
	it("shows whole minutes, as in the design", () => {
		expect(videoDurationLabel(300)).toBe("5 min");
		expect(videoDurationLabel(60)).toBe("1 min");
	});

	it("rounds to the nearest minute", () => {
		expect(videoDurationLabel(269)).toBe("4 min");
		expect(videoDurationLabel(270)).toBe("5 min");
		expect(videoDurationLabel(89.9)).toBe("1 min");
	});

	it("keeps counting in minutes past an hour", () => {
		expect(videoDurationLabel(75 * 60)).toBe("75 min");
	});

	it("shows the seconds under a minute", () => {
		expect(videoDurationLabel(45)).toBe("45 s");
		expect(videoDurationLabel(59.4)).toBe("59 s");
	});

	it("never shows zero seconds", () => {
		expect(videoDurationLabel(0.2)).toBe("1 s");
	});
});

describe("knownVideoDuration", () => {
	it("keeps a positive duration", () => {
		expect(knownVideoDuration(42.5)).toBe(42.5);
	});

	it("is null before the video loads or for a duration without an end", () => {
		expect(knownVideoDuration(0)).toBeNull();
		expect(knownVideoDuration(-1)).toBeNull();
		expect(knownVideoDuration(Number.NaN)).toBeNull();
		expect(knownVideoDuration(Number.POSITIVE_INFINITY)).toBeNull();
	});
});
