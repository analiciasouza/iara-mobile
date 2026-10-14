import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
	isNativePickerOpen,
	nativePicker,
	pickInNativePicker,
	spinPickerTo,
} from "@/test-support/native-picker";

import { Button } from "./button";
import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";
import { useNativeDateTimePicker } from "./native-date-time-picker";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const OPEN_LABEL = "Escolher";
const TITLE = "Data das aulas";

// Campos do relógio local, como saem do seletor.
const LESSON_DATE = new Date(2026, 8, 14, 10, 0);
const PICKED_DATE = new Date(2026, 8, 18, 10, 0);
const NOW = new Date(2026, 9, 8, 15, 30);

type HostElement = ReturnType<typeof screen.getByRole>;
type PickerOptions = Parameters<typeof useNativeDateTimePicker>[0];

function PickerOwner(options: PickerOptions) {
	const picker = useNativeDateTimePicker(options);

	return (
		<>
			<Button label={OPEN_LABEL} onPress={picker.open} />
			{picker.modal}
		</>
	);
}

function renderPicker(options: Partial<PickerOptions> = {}) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<PickerOwner
				mode="date"
				title={TITLE}
				value={LESSON_DATE}
				onChange={jest.fn()}
				{...options}
			/>
		</SafeAreaProvider>,
	);
}

function openPicker() {
	return fireEvent.press(
		screen.getByRole("button", {
			name: OPEN_LABEL,
			includeHiddenElements: true,
		}),
	);
}

function modalAround(element: HostElement) {
	for (let node = element.parent; node; node = node.parent) {
		if (node.type === MODAL_HOST) {
			return node;
		}
	}
	throw new Error("The element is not inside a modal");
}

describe("useNativeDateTimePicker", () => {
	afterEach(() => {
		jest.restoreAllMocks();
		jest.useRealTimers();
	});

	describe("on Android", () => {
		function mockAndroidDialog() {
			jest.replaceProperty(Platform, "OS", "android");
			return jest
				.spyOn(DateTimePickerAndroid, "open")
				.mockImplementation(jest.fn());
		}

		it("opens the system dialog in the given mode, on the current value, in 24 hours", async () => {
			const openDialog = mockAndroidDialog();
			await renderPicker({ mode: "time" });

			await openPicker();

			expect(openDialog).toHaveBeenCalledTimes(1);
			expect(openDialog).toHaveBeenCalledWith(
				expect.objectContaining({
					mode: "time",
					value: LESSON_DATE,
					is24Hour: true,
				}),
			);
		});

		it("opens the dialog on the current moment when there is no value", async () => {
			jest.useFakeTimers({ now: NOW });
			const openDialog = mockAndroidDialog();
			await renderPicker({ value: null });

			await openPicker();

			expect(openDialog).toHaveBeenCalledWith(
				expect.objectContaining({ value: NOW }),
			);
		});

		it("reports the date picked in the dialog", async () => {
			const openDialog = mockAndroidDialog();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			const [{ onValueChange }] = openDialog.mock.calls[0];
			onValueChange?.(
				{ nativeEvent: { timestamp: PICKED_DATE.getTime(), utcOffset: 0 } },
				PICKED_DATE,
			);

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(PICKED_DATE);
		});

		it("never renders the iOS card", async () => {
			mockAndroidDialog();
			await renderPicker();

			await openPicker();

			expect(isNativePickerOpen()).toBe(false);
			expect(screen.queryByRole("header", { name: TITLE })).toBeNull();
		});
	});

	describe("on iOS", () => {
		function mockIos() {
			jest.replaceProperty(Platform, "OS", "ios");
			return jest
				.spyOn(DateTimePickerAndroid, "open")
				.mockImplementation(jest.fn());
		}

		it("renders nothing until it is opened", async () => {
			mockIos();
			await renderPicker();

			expect(isNativePickerOpen()).toBe(false);
		});

		it("opens the wheel in a card with the given title, in Portuguese and in the light theme", async () => {
			const openDialog = mockIos();
			await renderPicker({ mode: "time" });

			await openPicker();

			expect(screen.getByRole("header", { name: TITLE })).toBeOnTheScreen();
			expect(nativePicker()).toHaveProp("mode", "time");
			expect(nativePicker()).toHaveProp("date", LESSON_DATE.getTime());
			expect(nativePicker()).toHaveProp("displayIOS", "spinner");
			expect(nativePicker()).toHaveProp("locale", "pt-BR");
			expect(nativePicker()).toHaveProp("themeVariant", "light");
			expect(openDialog).not.toHaveBeenCalled();
		});

		it("opens on the current moment when there is no value", async () => {
			jest.useFakeTimers({ now: NOW });
			mockIos();
			await renderPicker({ value: null });

			await openPicker();

			expect(nativePicker()).toHaveProp("date", NOW.getTime());
		});

		it("does not report the date while the wheel is still turning", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			await spinPickerTo(PICKED_DATE);

			expect(onChange).not.toHaveBeenCalled();
			expect(nativePicker()).toHaveProp("date", PICKED_DATE.getTime());
		});

		it("reports the date on the wheel and closes when confirmed", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			await pickInNativePicker(PICKED_DATE);

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(PICKED_DATE);
			expect(isNativePickerOpen()).toBe(false);
		});

		it("reports the date it opened on when confirmed without turning the wheel", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			await fireEvent.press(screen.getByRole("button", { name: "Confirmar" }));

			expect(onChange).toHaveBeenCalledWith(LESSON_DATE);
		});

		it("closes without reporting when cancelled, and forgets the turned wheel", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();
			await spinPickerTo(PICKED_DATE);

			await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

			expect(onChange).not.toHaveBeenCalled();
			expect(isNativePickerOpen()).toBe(false);

			await openPicker();

			expect(nativePicker()).toHaveProp("date", LESSON_DATE.getTime());
		});

		it("closes without reporting when the area outside the card is pressed", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			await fireEvent.press(
				screen.getByTestId(MODAL_CARD_BACKDROP_TEST_ID, {
					includeHiddenElements: true,
				}),
			);

			expect(onChange).not.toHaveBeenCalled();
			expect(isNativePickerOpen()).toBe(false);
		});

		it("closes without reporting when the system asks the modal to close", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderPicker({ onChange });
			await openPicker();

			await fireEvent(modalAround(nativePicker()), "requestClose");

			expect(onChange).not.toHaveBeenCalled();
			expect(isNativePickerOpen()).toBe(false);
		});
	});
});
