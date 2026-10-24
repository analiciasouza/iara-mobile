import { VIDEO } from "@/test-support/wellbeing-fixtures";

import { mockedVideoDurationLabel } from "./wellbeing-media";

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

	it("never calls the network", () => {
		mockedVideoDurationLabel(VIDEO);

		expect(globalThis.fetch).not.toHaveBeenCalled();
	});
});
