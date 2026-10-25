import { act, render, screen } from "@testing-library/react-native";
import { StatusBar } from "expo-status-bar";
import { AccessibilityInfo } from "react-native";

import {
	AnimatedSplash,
	REDUCED_MOTION_SPLASH_DURATION_MS,
	SPLASH_DURATION_MS,
} from "./animated-splash";

jest.mock("expo-status-bar", () => ({ StatusBar: jest.fn(() => null) }));

// Margem de alguns quadros: o Reanimated encerra cada animação no primeiro quadro depois do prazo.
const FRAME_MARGIN_MS = 100;
const MAX_SPLASH_DURATION_MS = 2000;
// Oito passos de 90°, como os quadros do PDF.
const FULL_SPIN = "720deg";
const NO_SPIN = "0deg";

type HostElement = ReturnType<typeof screen.getByRole>;
type AnimatedLayerStyle = {
	opacity: number;
	transform?: { rotate: string }[];
};

const isReduceMotionEnabled = jest.mocked(
	AccessibilityInfo.isReduceMotionEnabled,
);

function advanceTime(milliseconds: number) {
	return act(() => jest.advanceTimersByTimeAsync(milliseconds));
}

// A estrela e o logotipo não são elementos de acessibilidade (o splash inteiro é a imagem "IARA"):
// a camada de cada um é achada pela ordem dentro do splash. O valor corrente da animação fica em
// `jestAnimatedStyle`, que o Reanimated expõe só nos testes.
function firstChildOf(element: HostElement) {
	const [child] = element.children;
	if (typeof child !== "object") {
		throw new Error("expected an element as the first child");
	}
	return child;
}

function animatedStyleOf(layer: HostElement): AnimatedLayerStyle {
	return firstChildOf(layer).props.jestAnimatedStyle.value;
}

function animatedLayers() {
	const background = firstChildOf(screen.getByRole("image", { name: "IARA" }));
	const [starLayer, logoLayer] = background.children.filter(
		(child): child is HostElement => typeof child === "object",
	);
	return { star: animatedStyleOf(starLayer), logo: animatedStyleOf(logoLayer) };
}

async function renderSplash() {
	const onFinish = jest.fn();
	const view = await render(<AnimatedSplash onFinish={onFinish} />);
	return { onFinish, view };
}

describe("AnimatedSplash", () => {
	beforeEach(() => {
		jest.useFakeTimers();
		isReduceMotionEnabled.mockReset();
		isReduceMotionEnabled.mockResolvedValue(false);
	});

	afterEach(() => {
		jest.useRealTimers();
	});

	it("is read as the IARA brand and holds the focus of the screen reader", async () => {
		await renderSplash();

		const splash = screen.getByRole("image", { name: "IARA" });
		expect(splash).toBeOnTheScreen();
		expect(splash).toHaveProp("accessibilityViewIsModal", true);
	});

	it("declares the dark status bar over the white background", async () => {
		await renderSplash();

		expect(jest.mocked(StatusBar)).toHaveBeenCalledWith(
			expect.objectContaining({ style: "dark" }),
			undefined,
		);
	});

	it("lasts at most two seconds", () => {
		expect(SPLASH_DURATION_MS).toBeLessThanOrEqual(MAX_SPLASH_DURATION_MS);
		expect(REDUCED_MOTION_SPLASH_DURATION_MS).toBeLessThan(SPLASH_DURATION_MS);
	});

	it("starts as the still star of the native splash, without the full logo", async () => {
		await renderSplash();

		const { star, logo } = animatedLayers();
		expect(star.opacity).toBe(1);
		expect(star.transform).toEqual([{ rotate: NO_SPIN }]);
		expect(logo.opacity).toBe(0);
	});

	it("turns the star twice around and swaps it for the full logo before leaving", async () => {
		await renderSplash();

		await advanceTime(SPLASH_DURATION_MS - FRAME_MARGIN_MS);

		const { star, logo } = animatedLayers();
		expect(star.transform).toEqual([{ rotate: FULL_SPIN }]);
		expect(star.opacity).toBe(0);
		expect(logo.opacity).toBe(1);
	});

	it("finishes only once the whole sequence has played", async () => {
		const { onFinish } = await renderSplash();

		await advanceTime(SPLASH_DURATION_MS - FRAME_MARGIN_MS);
		expect(onFinish).not.toHaveBeenCalled();

		await advanceTime(2 * FRAME_MARGIN_MS);
		expect(onFinish).toHaveBeenCalledTimes(1);
	});

	it("does not finish again after the sequence is over", async () => {
		const { onFinish } = await renderSplash();

		await advanceTime(2 * SPLASH_DURATION_MS);

		expect(onFinish).toHaveBeenCalledTimes(1);
	});

	it("skips the spin and only shows the logo for an instant when reduce motion is on", async () => {
		isReduceMotionEnabled.mockResolvedValue(true);
		const { onFinish } = await renderSplash();

		await advanceTime(REDUCED_MOTION_SPLASH_DURATION_MS - FRAME_MARGIN_MS);
		const { star, logo } = animatedLayers();
		expect(star.transform).toEqual([{ rotate: NO_SPIN }]);
		expect(star.opacity).toBe(0);
		expect(logo.opacity).toBe(1);
		expect(onFinish).not.toHaveBeenCalled();

		await advanceTime(2 * FRAME_MARGIN_MS);
		expect(onFinish).toHaveBeenCalledTimes(1);
	});

	it("does not spin when the reduce motion setting cannot be read", async () => {
		isReduceMotionEnabled.mockRejectedValue(new Error("setting unavailable"));
		const { onFinish } = await renderSplash();

		await advanceTime(REDUCED_MOTION_SPLASH_DURATION_MS + FRAME_MARGIN_MS);

		expect(onFinish).toHaveBeenCalledTimes(1);
	});

	it("keeps the still star and does not finish while the reduce motion setting is being read", async () => {
		isReduceMotionEnabled.mockReturnValue(new Promise(() => undefined));
		const { onFinish } = await renderSplash();

		await advanceTime(2 * SPLASH_DURATION_MS);

		expect(onFinish).not.toHaveBeenCalled();
		expect(screen.getByRole("image", { name: "IARA" })).toBeOnTheScreen();
	});

	it("does not finish when it leaves the screen before the setting is read", async () => {
		let answerSetting: (enabled: boolean) => void = () => undefined;
		isReduceMotionEnabled.mockReturnValue(
			new Promise((resolve) => {
				answerSetting = resolve;
			}),
		);
		const { onFinish, view } = await renderSplash();

		await view.unmount();
		await act(async () => answerSetting(false));
		await advanceTime(2 * SPLASH_DURATION_MS);

		expect(onFinish).not.toHaveBeenCalled();
	});
});
