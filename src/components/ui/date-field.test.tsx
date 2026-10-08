import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { fireEvent, render, screen } from "@testing-library/react-native";
import CalendarDays from "lucide-react-native/icons/calendar-days";
import type { ReactElement } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors } from "@/constants/theme";

import { DateField } from "./date-field";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const LABEL = "Data da aula";

// Campos do relógio local, como saem do seletor.
const LESSON_DATE = new Date(2026, 8, 24, 10, 0);
const PICKED_DATE = new Date(2026, 0, 5, 10, 0);

function renderOnDevice(element: ReactElement) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			{element}
		</SafeAreaProvider>,
	);
}

function mockAndroidDialog() {
	jest.replaceProperty(Platform, "OS", "android");
	return jest
		.spyOn(DateTimePickerAndroid, "open")
		.mockImplementation(jest.fn());
}

describe("DateField", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the date in the pattern of the design", async () => {
		await renderOnDevice(
			<DateField label={LABEL} value={LESSON_DATE} onChange={jest.fn()} />,
		);

		expect(screen.getByText("24/09/2026")).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: LABEL }),
		).toHaveAccessibilityValue({ text: "24/09/2026" });
	});

	it("shows the date placeholder of the design while empty", async () => {
		await renderOnDevice(
			<DateField label={LABEL} value={null} onChange={jest.fn()} />,
		);

		expect(screen.getByText("dd/mm/aaaa")).toBeOnTheScreen();
	});

	it("shows the given placeholder instead of the default one", async () => {
		await renderOnDevice(
			<DateField
				label={LABEL}
				value={null}
				onChange={jest.fn()}
				placeholder="Escolha o dia"
			/>,
		);

		expect(screen.getByText("Escolha o dia")).toBeOnTheScreen();
		expect(screen.queryByText("dd/mm/aaaa")).not.toBeOnTheScreen();
	});

	it("draws the calendar icon", async () => {
		await renderOnDevice(
			<>
				<DateField label={LABEL} value={null} onChange={jest.fn()} />
				<View testID="calendar-reference">
					<CalendarDays color={Colors.text} />
				</View>
			</>,
		);

		const [fieldIcon] = screen.getByRole("button", { name: LABEL }).children;
		const [referenceIcon] = screen.getByTestId("calendar-reference").children;
		const fieldIconShape = JSON.stringify(childrenShapeOf(fieldIcon));

		expect(fieldIconShape).toContain('"d":');
		expect(fieldIconShape).toBe(JSON.stringify(childrenShapeOf(referenceIcon)));
	});

	it("opens the system picker in date mode and reports the picked local date", async () => {
		const openDialog = mockAndroidDialog();
		const onChange = jest.fn();
		await renderOnDevice(
			<DateField label={LABEL} value={LESSON_DATE} onChange={onChange} />,
		);

		await fireEvent.press(screen.getByRole("button", { name: LABEL }));
		const [{ mode, value, onValueChange }] = openDialog.mock.calls[0];
		onValueChange?.(
			{ nativeEvent: { timestamp: PICKED_DATE.getTime(), utcOffset: 0 } },
			PICKED_DATE,
		);

		expect(mode).toBe("date");
		expect(value).toBe(LESSON_DATE);
		expect(onChange).toHaveBeenCalledWith(PICKED_DATE);
	});

	it("shows required mark and error like the other fields", async () => {
		await renderOnDevice(
			<DateField
				label={LABEL}
				required
				error="Informe a data da aula"
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: `${LABEL}, obrigatório` }),
		).toHaveProp("accessibilityHint", "Informe a data da aula");
		expect(
			screen.getByRole("alert", { name: "Informe a data da aula" }),
		).toBeOnTheScreen();
	});
});

type HostChild = ReturnType<typeof screen.getByRole>["children"][number];

// Forma do desenho do ícone (elementos SVG e seus traços), sem tamanho nem cor.
function childrenShapeOf(element: HostChild): unknown {
	if (typeof element === "string") {
		return element;
	}
	return element.children.map((child) =>
		typeof child === "string"
			? child
			: { type: child.type, d: child.props.d, shape: childrenShapeOf(child) },
	);
}
