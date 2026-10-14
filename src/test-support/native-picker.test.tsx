import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { DateField } from "@/components/ui/date-field";

import {
	isNativePickerOpen,
	nativePicker,
	pickInNativePicker,
	spinPickerTo,
} from "./native-picker";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const LESSON_DAY = new Date(2026, 8, 14);
const PICKED_DAY = new Date(2026, 8, 18);

function ControlledDateField({ label }: { label: string }) {
	const [date, setDate] = useState<Date | null>(LESSON_DAY);

	return <DateField label={label} value={date} onChange={setDate} />;
}

function BlankScreen() {
	return null;
}

function renderFields(labels: string[]) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{labels.map((label) => (
				<ControlledDateField key={label} label={label} />
			))}
		</SafeAreaProvider>,
	);
}

function field(label: string) {
	return screen.getByRole("button", {
		name: label,
		includeHiddenElements: true,
	});
}

describe("native picker test support", () => {
	it("reports no picker on a screen that draws nothing", async () => {
		await render(<BlankScreen />);

		expect(isNativePickerOpen()).toBe(false);
	});

	it("reports no picker while every field is closed", async () => {
		await renderFields(["Data da aula"]);

		expect(isNativePickerOpen()).toBe(false);
		expect(() => nativePicker()).toThrow(
			"Expected one native picker on the screen, found 0",
		);
	});

	it("finds the picker a field opened", async () => {
		await renderFields(["Data da aula"]);

		await fireEvent.press(field("Data da aula"));

		expect(isNativePickerOpen()).toBe(true);
		expect(nativePicker()).toHaveProp("date", LESSON_DAY.getTime());
	});

	it("turns the wheel without confirming the choice", async () => {
		await renderFields(["Data da aula"]);
		await fireEvent.press(field("Data da aula"));

		await spinPickerTo(PICKED_DAY);

		expect(nativePicker()).toHaveProp("date", PICKED_DAY.getTime());
		expect(field("Data da aula")).toHaveAccessibilityValue({
			text: "14/09/2026",
		});
	});

	it("picks the date and confirms it, closing the picker", async () => {
		await renderFields(["Data da aula"]);
		await fireEvent.press(field("Data da aula"));

		await pickInNativePicker(PICKED_DAY);

		expect(isNativePickerOpen()).toBe(false);
		expect(field("Data da aula")).toHaveAccessibilityValue({
			text: "18/09/2026",
		});
	});

	it("refuses to guess between two open pickers", async () => {
		await renderFields(["Data da aula", "Data da prova"]);
		await fireEvent.press(field("Data da aula"));
		await fireEvent.press(field("Data da prova"));

		expect(() => nativePicker()).toThrow(
			"Expected one native picker on the screen, found 2",
		);
	});
});
