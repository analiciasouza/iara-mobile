import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { fireEvent, render, screen } from "@testing-library/react-native";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import type { ReactElement } from "react";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors, Sizes } from "@/constants/theme";

import { DateTimeField } from "./date-time-field";
import { MODAL_CARD_BACKDROP_TEST_ID } from "./modal-card";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const NATIVE_PICKER_HOST = "RNDateTimePicker";
const LABEL = "Data da aula";
const PLACEHOLDER = "dd/mm/aaaa";
const FORMATTED_VALUE = "data formatada";

// Campos do relógio local, como saem do seletor: 24 de setembro de 2026, 10h.
const LESSON_DATE = new Date(2026, 8, 24, 10, 0);
const PICKED_DATE = new Date(2026, 9, 2, 10, 0);
const NOW = new Date(2026, 9, 8, 15, 30);

type HostElement = ReturnType<typeof screen.getByRole>;
type FieldProps = Partial<Parameters<typeof DateTimeField>[0]>;

function renderField(props: FieldProps = {}) {
	const element: ReactElement = (
		<DateTimeField
			label={LABEL}
			mode="date"
			icon={CalendarDays}
			value={null}
			onChange={jest.fn()}
			formatValue={() => FORMATTED_VALUE}
			placeholder={PLACEHOLDER}
			{...props}
		/>
	);

	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function field() {
	return screen.getByRole("button", {
		name: new RegExp(`^${LABEL}`),
		includeHiddenElements: true,
	});
}

function descendantsOf(element: HostElement): HostElement[] {
	return element.children.flatMap((child) =>
		typeof child === "string" ? [] : [child, ...descendantsOf(child)],
	);
}

function rootElement() {
	if (!screen.root) {
		throw new Error("Nothing is rendered");
	}
	return screen.root;
}

function nativePicker() {
	const picker = descendantsOf(rootElement()).find(
		({ type }) => type === NATIVE_PICKER_HOST,
	);
	if (!picker) {
		throw new Error("The native picker is not on the screen");
	}
	return picker;
}

function isNativePickerOpen() {
	return descendantsOf(rootElement()).some(
		({ type }) => type === NATIVE_PICKER_HOST,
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

function spinTo(date: Date) {
	return fireEvent(nativePicker(), "change", {
		nativeEvent: { timestamp: date.getTime(), utcOffset: 0 },
	});
}

describe("DateTimeField", () => {
	afterEach(() => {
		jest.restoreAllMocks();
		jest.useRealTimers();
	});

	describe("field", () => {
		it("is a button named by its label, with the placeholder as value while empty", async () => {
			await renderField();

			expect(field()).toHaveAccessibilityValue({ text: PLACEHOLDER });
			expect(field()).toBeEnabled();
			expect(screen.getByText(LABEL)).toBeOnTheScreen();
			expect(screen.getByText(PLACEHOLDER)).toHaveProp(
				"className",
				expect.stringContaining("text-text-muted"),
			);
		});

		it("hides the visible label when asked, still naming the field by it", async () => {
			await renderField({ labelHidden: true });

			expect(screen.queryByText(LABEL)).toBeNull();
			expect(field()).toHaveProp("accessibilityLabel", LABEL);
		});

		it("shows the value through the given formatter, never formatting by itself", async () => {
			const formatValue = jest.fn(() => FORMATTED_VALUE);

			await renderField({ value: LESSON_DATE, formatValue });

			expect(formatValue).toHaveBeenCalledWith(LESSON_DATE);
			expect(screen.getByText(FORMATTED_VALUE)).toBeOnTheScreen();
			expect(field()).toHaveAccessibilityValue({ text: FORMATTED_VALUE });
			expect(screen.queryByText(PLACEHOLDER)).not.toBeOnTheScreen();
		});

		it("draws the given icon before the text, at the icon size", async () => {
			await renderField();

			const [icon, text] = field().children;

			expect(icon).toHaveProp("stroke", Colors.text);
			expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
			expect(text).toHaveTextContent(PLACEHOLDER);
		});

		it("announces required and optional marks like the other fields", async () => {
			await renderField({ required: true });

			expect(
				screen.getByRole("button", { name: `${LABEL}, obrigatório` }),
			).toBeOnTheScreen();
			expect(screen.getByText(`${LABEL} *`)).toBeOnTheScreen();
		});

		it("shows the optional mark", async () => {
			await renderField({ optional: true });

			expect(
				screen.getByRole("button", { name: `${LABEL}, opcional` }),
			).toBeOnTheScreen();
			expect(screen.getByText(`${LABEL} (opcional)`)).toBeOnTheScreen();
		});

		it("shows the error below the field and reads it with the field", async () => {
			await renderField({ error: "Informe a data da aula" });

			expect(
				screen.getByRole("alert", { name: "Informe a data da aula" }),
			).toBeOnTheScreen();
			expect(field()).toHaveProp("accessibilityHint", "Informe a data da aula");
		});
	});

	describe("on Android", () => {
		function mockAndroidDialog() {
			jest.replaceProperty(Platform, "OS", "android");
			return jest
				.spyOn(DateTimePickerAndroid, "open")
				.mockImplementation(jest.fn());
		}

		it("opens the system dialog in the given mode, on the current value", async () => {
			const openDialog = mockAndroidDialog();
			await renderField({ value: LESSON_DATE, mode: "time" });

			await fireEvent.press(field());

			expect(openDialog).toHaveBeenCalledTimes(1);
			expect(openDialog).toHaveBeenCalledWith(
				expect.objectContaining({
					mode: "time",
					value: LESSON_DATE,
					is24Hour: true,
				}),
			);
		});

		it("opens the dialog on the current moment while the field is empty", async () => {
			jest.useFakeTimers({ now: NOW });
			const openDialog = mockAndroidDialog();
			await renderField();

			await fireEvent.press(field());

			expect(openDialog).toHaveBeenCalledWith(
				expect.objectContaining({ mode: "date", value: NOW }),
			);
		});

		it("reports the date picked in the dialog", async () => {
			const openDialog = mockAndroidDialog();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

			const [{ onValueChange }] = openDialog.mock.calls[0];
			onValueChange?.(
				{ nativeEvent: { timestamp: PICKED_DATE.getTime(), utcOffset: 0 } },
				PICKED_DATE,
			);

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(PICKED_DATE);
		});

		it("keeps the value when the dialog is cancelled without a choice", async () => {
			const openDialog = mockAndroidDialog();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

			const [{ onDismiss }] = openDialog.mock.calls[0];
			onDismiss?.();

			expect(onChange).not.toHaveBeenCalled();
			expect(field()).toHaveAccessibilityValue({ text: FORMATTED_VALUE });
		});

		it("does not render the iOS picker", async () => {
			mockAndroidDialog();
			await renderField({ value: LESSON_DATE });

			await fireEvent.press(field());

			expect(isNativePickerOpen()).toBe(false);
			expect(
				screen.queryByRole("button", { name: "Confirmar" }),
			).not.toBeOnTheScreen();
		});

		it("does not open the dialog when disabled", async () => {
			const openDialog = mockAndroidDialog();
			await renderField({ disabled: true });

			await fireEvent.press(field());

			expect(field()).toBeDisabled();
			expect(openDialog).not.toHaveBeenCalled();
		});
	});

	describe("on iOS", () => {
		function mockIos() {
			jest.replaceProperty(Platform, "OS", "ios");
			return jest
				.spyOn(DateTimePickerAndroid, "open")
				.mockImplementation(jest.fn());
		}

		it("keeps the picker closed until the field is pressed", async () => {
			mockIos();
			await renderField({ value: LESSON_DATE });

			expect(isNativePickerOpen()).toBe(false);
		});

		it("opens the native wheel picker in a modal titled by the label, never the Android dialog", async () => {
			const openDialog = mockIos();
			await renderField({ value: LESSON_DATE, mode: "time" });

			await fireEvent.press(field());

			expect(screen.getByRole("header", { name: LABEL })).toBeOnTheScreen();
			expect(nativePicker()).toHaveProp("mode", "time");
			expect(nativePicker()).toHaveProp("date", LESSON_DATE.getTime());
			expect(nativePicker()).toHaveProp("displayIOS", "spinner");
			expect(nativePicker()).toHaveProp("locale", "pt-BR");
			expect(nativePicker()).toHaveProp("themeVariant", "light");
			expect(openDialog).not.toHaveBeenCalled();
		});

		it("opens the picker on the current moment while the field is empty", async () => {
			jest.useFakeTimers({ now: NOW });
			mockIos();
			await renderField();

			await fireEvent.press(field());

			expect(nativePicker()).toHaveProp("date", NOW.getTime());
		});

		it("does not report the date while the wheel is still turning", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

			await spinTo(PICKED_DATE);

			expect(onChange).not.toHaveBeenCalled();
			expect(nativePicker()).toHaveProp("date", PICKED_DATE.getTime());
		});

		it("reports the date on the wheel and closes when confirmed", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());
			await spinTo(PICKED_DATE);

			await fireEvent.press(screen.getByRole("button", { name: "Confirmar" }));

			expect(onChange).toHaveBeenCalledTimes(1);
			expect(onChange).toHaveBeenCalledWith(PICKED_DATE);
			expect(isNativePickerOpen()).toBe(false);
		});

		it("reports the date the picker opened on when confirmed without turning the wheel", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

			await fireEvent.press(screen.getByRole("button", { name: "Confirmar" }));

			expect(onChange).toHaveBeenCalledWith(LESSON_DATE);
		});

		it("closes without reporting when cancelled, even after turning the wheel", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());
			await spinTo(PICKED_DATE);

			await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

			expect(onChange).not.toHaveBeenCalled();
			expect(isNativePickerOpen()).toBe(false);
		});

		it("discards the cancelled choice: reopening starts from the value again", async () => {
			mockIos();
			await renderField({ value: LESSON_DATE });
			await fireEvent.press(field());
			await spinTo(PICKED_DATE);
			await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

			await fireEvent.press(field());

			expect(nativePicker()).toHaveProp("date", LESSON_DATE.getTime());
		});

		it("closes without reporting when the area outside the card is pressed", async () => {
			mockIos();
			const onChange = jest.fn();
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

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
			await renderField({ value: LESSON_DATE, onChange });
			await fireEvent.press(field());

			await fireEvent(modalAround(nativePicker()), "requestClose");

			expect(onChange).not.toHaveBeenCalled();
			expect(isNativePickerOpen()).toBe(false);
		});

		it("does not open the picker when disabled", async () => {
			mockIos();
			await renderField({ value: LESSON_DATE, disabled: true });

			await fireEvent.press(field());

			expect(field()).toBeDisabled();
			expect(isNativePickerOpen()).toBe(false);
		});
	});
});
