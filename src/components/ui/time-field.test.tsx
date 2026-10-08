import { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { fireEvent, render, screen } from "@testing-library/react-native";
import Clock from "lucide-react-native/icons/clock";
import type { ReactElement } from "react";
import { Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { Colors } from "@/constants/theme";

import { TimeField } from "./time-field";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const LABEL = "Hora de Início";

// Campos do relógio local, como saem do seletor.
const LESSON_START = new Date(2026, 8, 24, 10, 0);
const PICKED_TIME = new Date(2026, 8, 24, 7, 5);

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

describe("TimeField", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	it("shows the time in the pattern of the design", async () => {
		await renderOnDevice(
			<TimeField label={LABEL} value={LESSON_START} onChange={jest.fn()} />,
		);

		expect(screen.getByText("10:00")).toBeOnTheScreen();
		expect(
			screen.getByRole("button", { name: LABEL }),
		).toHaveAccessibilityValue({ text: "10:00" });
	});

	it("shows the time placeholder of the design while empty", async () => {
		await renderOnDevice(
			<TimeField label={LABEL} value={null} onChange={jest.fn()} />,
		);

		expect(screen.getByText("--:--")).toBeOnTheScreen();
	});

	it("shows the given placeholder instead of the default one", async () => {
		await renderOnDevice(
			<TimeField
				label={LABEL}
				value={null}
				onChange={jest.fn()}
				placeholder="Escolha a hora"
			/>,
		);

		expect(screen.getByText("Escolha a hora")).toBeOnTheScreen();
		expect(screen.queryByText("--:--")).not.toBeOnTheScreen();
	});

	it("draws the clock icon", async () => {
		await renderOnDevice(
			<>
				<TimeField label={LABEL} value={null} onChange={jest.fn()} />
				<View testID="clock-reference">
					<Clock color={Colors.text} />
				</View>
			</>,
		);

		const [fieldIcon] = screen.getByRole("button", { name: LABEL }).children;
		const [referenceIcon] = screen.getByTestId("clock-reference").children;
		const fieldIconShape = JSON.stringify(childrenShapeOf(fieldIcon));

		expect(fieldIconShape).toContain('"d":');
		expect(fieldIconShape).toBe(JSON.stringify(childrenShapeOf(referenceIcon)));
	});

	it("opens the system picker in time mode and reports the picked local time", async () => {
		const openDialog = mockAndroidDialog();
		const onChange = jest.fn();
		await renderOnDevice(
			<TimeField label={LABEL} value={LESSON_START} onChange={onChange} />,
		);

		await fireEvent.press(screen.getByRole("button", { name: LABEL }));
		const [{ mode, value, onValueChange }] = openDialog.mock.calls[0];
		onValueChange?.(
			{ nativeEvent: { timestamp: PICKED_TIME.getTime(), utcOffset: 0 } },
			PICKED_TIME,
		);

		expect(mode).toBe("time");
		expect(value).toBe(LESSON_START);
		expect(onChange).toHaveBeenCalledWith(PICKED_TIME);
	});

	it("shows required mark and error like the other fields", async () => {
		await renderOnDevice(
			<TimeField
				label={LABEL}
				required
				error="Informe a hora de início"
				value={null}
				onChange={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: `${LABEL}, obrigatório` }),
		).toHaveProp("accessibilityHint", "Informe a hora de início");
		expect(
			screen.getByRole("alert", { name: "Informe a hora de início" }),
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
