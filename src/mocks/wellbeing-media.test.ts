import { PDF, VIDEO } from "@/test-support/wellbeing-fixtures";

import { mockedPdfDetails, mockedVideoDurationLabel } from "./wellbeing-media";

describe("wellbeing media mock", () => {
	beforeEach(() => {
		globalThis.fetch = jest.fn();
	});

	it("gives every video the duration shown in the design", () => {
		expect(mockedVideoDurationLabel(VIDEO)).toBe("5 min");
		expect(mockedVideoDurationLabel({ ...VIDEO, id: "other-video" })).toBe(
			"5 min",
		);
	});

	it("gives every PDF the pages and the size shown in the design", () => {
		expect(mockedPdfDetails(PDF)).toEqual({
			pageCount: 8,
			sizeLabel: "2,4 MB",
			previewPage: 1,
		});
	});

	it("previews a page that exists in the document", () => {
		const { previewPage, pageCount } = mockedPdfDetails(PDF);

		expect(previewPage).toBeGreaterThanOrEqual(1);
		expect(previewPage).toBeLessThanOrEqual(pageCount);
	});

	it("never calls the network", () => {
		mockedVideoDurationLabel(VIDEO);
		mockedPdfDetails(PDF);

		expect(globalThis.fetch).not.toHaveBeenCalled();
	});
});
