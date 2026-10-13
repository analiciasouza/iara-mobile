import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Sizes } from "@/constants/theme";
import {
	isNativePickerOpen,
	nativePicker,
	pickInNativePicker,
} from "@/test-support/native-picker";

import { DateSelector } from "./date-selector";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const SELECTOR_LABEL = "Data das aulas";
const SELECTED_DAY = new Date(2026, 8, 14);
const PICKED_DAY = new Date(2026, 2, 5, 16, 20);

function ControlledSelector({
	onChange,
}: {
	onChange: (localDay: Date) => void;
}) {
	const [day, setDay] = useState(SELECTED_DAY);

	return (
		<DateSelector
			value={day}
			onChange={(pickedDay) => {
				setDay(pickedDay);
				onChange(pickedDay);
			}}
		/>
	);
}

function renderSelector(onChange: (localDay: Date) => void = jest.fn()) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<ControlledSelector onChange={onChange} />
		</SafeAreaProvider>,
	);
}

function selector() {
	return screen.getByRole("button", {
		name: SELECTOR_LABEL,
		includeHiddenElements: true,
	});
}

describe("DateSelector", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the selected day in full, as the design does", async () => {
		await renderSelector();

		expect(screen.getByText("14 de setembro de 2026")).toBeOnTheScreen();
	});

	it("is a button named by what it selects, with the day as its value", async () => {
		await renderSelector();

		expect(selector()).toHaveAccessibilityValue({
			text: "14 de setembro de 2026",
		});
	});

	it("is a primary pill of the minimum touch height, for the dark header", async () => {
		await renderSelector();

		const classes = String(selector().props.className);

		expect(classes).toContain("min-h-touch");
		expect(classes).toContain("rounded-full bg-primary");
	});

	it("draws the calendar before the date and the arrow after it, over primary", async () => {
		await renderSelector();

		const [calendar, date, arrow] = selector().children;

		expect(calendar).toHaveProp("stroke", Colors["on-primary"]);
		expect(calendar).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
		expect(date).toHaveTextContent("14 de setembro de 2026");
		expect(arrow).toHaveProp("stroke", Colors["on-primary"]);
	});

	it("keeps the picker closed until pressed", async () => {
		await renderSelector();

		expect(isNativePickerOpen()).toBe(false);
	});

	it("opens the native date picker on the selected day", async () => {
		await renderSelector();

		await fireEvent.press(selector());

		expect(nativePicker()).toHaveProp("mode", "date");
		expect(nativePicker()).toHaveProp("date", SELECTED_DAY.getTime());
		expect(
			screen.getByRole("header", { name: SELECTOR_LABEL }),
		).toBeOnTheScreen();
	});

	it("reports the picked day and shows it", async () => {
		const onChange = jest.fn();
		await renderSelector(onChange);
		await fireEvent.press(selector());

		await pickInNativePicker(PICKED_DAY);

		expect(onChange).toHaveBeenCalledTimes(1);
		expect(onChange).toHaveBeenCalledWith(PICKED_DAY);
		expect(screen.getByText("5 de março de 2026")).toBeOnTheScreen();
	});

	it("keeps the day when the picker is cancelled", async () => {
		const onChange = jest.fn();
		await renderSelector(onChange);
		await fireEvent.press(selector());

		await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

		expect(onChange).not.toHaveBeenCalled();
		expect(screen.getByText("14 de setembro de 2026")).toBeOnTheScreen();
	});

	it("opens the system dialog on Android, in date mode", async () => {
		jest.replaceProperty(Platform, "OS", "android");
		const openDialog = jest
			.spyOn(DateTimePickerAndroid, "open")
			.mockImplementation(jest.fn());
		await renderSelector();

		await fireEvent.press(selector());

		expect(openDialog).toHaveBeenCalledWith(
			expect.objectContaining({ mode: "date", value: SELECTED_DAY }),
		);
	});
});
