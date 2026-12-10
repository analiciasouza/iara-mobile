import { fileSizeLabel } from "./file-size";

describe("fileSizeLabel", () => {
	it("shows megabytes with a comma decimal, as in the design", () => {
		expect(fileSizeLabel(2_400_000)).toBe("2,4 MB");
	});

	it("rounds to one decimal", () => {
		expect(fileSizeLabel(2_456_789)).toBe("2,5 MB");
		expect(fileSizeLabel(1_234)).toBe("1,2 KB");
	});

	it("drops a zero decimal", () => {
		expect(fileSizeLabel(2_000_000)).toBe("2 MB");
		expect(fileSizeLabel(300_000)).toBe("300 KB");
	});

	it("shows bytes without a fraction", () => {
		expect(fileSizeLabel(512)).toBe("512 B");
		expect(fileSizeLabel(0)).toBe("0 B");
	});

	it("moves to the next unit when the rounding reaches it", () => {
		expect(fileSizeLabel(999_960)).toBe("1 MB");
		expect(fileSizeLabel(999)).toBe("999 B");
		expect(fileSizeLabel(1_000)).toBe("1 KB");
	});

	it("shows gigabytes and stops at the largest unit", () => {
		expect(fileSizeLabel(1_500_000_000)).toBe("1,5 GB");
		expect(fileSizeLabel(2_000_000_000_000_000)).toBe("2000 TB");
	});

	it("treats a negative size as zero", () => {
		expect(fileSizeLabel(-1)).toBe("0 B");
	});
});
