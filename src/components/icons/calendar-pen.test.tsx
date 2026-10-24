import { render } from "@testing-library/react-native";

import { CalendarPen } from "./calendar-pen";

describe("CalendarPen", () => {
	it("draws a 24pt icon in the current color by default", async () => {
		const { toJSON } = await render(<CalendarPen />);

		const icon = toJSON();
		expect(icon).toHaveProp("stroke", "currentColor");
		expect(icon).toHaveStyle({ width: 24, height: 24 });
	});

	it("uses the given size and color", async () => {
		const { toJSON } = await render(<CalendarPen size={20} color="#134E4A" />);

		const icon = toJSON();
		expect(icon).toHaveProp("stroke", "#134E4A");
		expect(icon).toHaveStyle({ width: 20, height: 20 });
	});
});
