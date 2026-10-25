import { act, render, screen } from "@testing-library/react-native";
import { StatusBar } from "expo-status-bar";
import { AccessibilityInfo } from "react-native";

import {
	AnimatedSplash,
	REDUCED_MOTION_SPLASH_DURATION_MS,
	SPLASH_DURATION_MS,
} from "./animated-splash";

jest.mock("expo-status-bar", () => ({
	...jest.requireActual("expo-status-bar"),
	StatusBar: jest.fn(() => null),
}));

// Margem de alguns quadros: o Reanimated encerra cada animação no primeiro quadro depois do prazo.
const FRAME_MARGIN_MS = 100;
const MAX_SPLASH_DURATION_MS = 2000;
// Intervalo entre quadros do componente; os testes leem cada quadro no meio do seu intervalo.
const STAR_FRAME_MS = 115;
const UPRIGHT = "0deg";
const HALF_TURN = "180deg";

const STAR_FRAME_A = require("../../assets/images/splash.png");
const STAR_FRAME_B = require("../../assets/images/splash_2.png");

// Ordem da página 3 do PDF: A, B, A girada 180°, B girada 180°, e de novo, até o nono quadro.
const EXPECTED_FRAMES = [
	{ source: STAR_FRAME_A, rotation: UPRIGHT },
	{ source: STAR_FRAME_B, rotation: UPRIGHT },
	{ source: STAR_FRAME_A, rotation: HALF_TURN },
	{ source: STAR_FRAME_B, rotation: HALF_TURN },
	{ source: STAR_FRAME_A, rotation: UPRIGHT },
	{ source: STAR_FRAME_B, rotation: UPRIGHT },
	{ source: STAR_FRAME_A, rotation: HALF_TURN },
	{ source: STAR_FRAME_B, rotation: HALF_TURN },
	{ source: STAR_FRAME_A, rotation: UPRIGHT },
];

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

function elementChildrenOf(element: HostElement) {
	return element.children.filter(
		(child): child is HostElement => typeof child === "object",
	);
}

function animatedLayers() {
	const background = firstChildOf(screen.getByRole("image", { name: "IARA" }));
	const [starLayer, logoLayer] = elementChildrenOf(background);
	return { star: animatedStyleOf(starLayer), logo: animatedStyleOf(logoLayer) };
}

// Os dois quadros ficam montados dentro da camada da estrela; o visível é o de opacidade 1.
function starFrameImages() {
	const background = firstChildOf(screen.getByRole("image", { name: "IARA" }));
	const [starLayer] = elementChildrenOf(background);
	return elementChildrenOf(firstChildOf(starLayer)).map((frame) => ({
		opacity: frame.props.jestAnimatedStyle.value.opacity,
		image: firstChildOf(frame),
	}));
}

function visibleStarFrame() {
	const visibleFrames = starFrameImages().filter(
		({ opacity }) => opacity === 1,
	);
	expect(visibleFrames).toHaveLength(1);
	return {
		source: visibleFrames[0].image.props.source,
		rotation: animatedLayers().star.transform?.[0].rotate,
	};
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

	it("starts as frame A, still and upright like the native splash, without the full logo", async () => {
		await renderSplash();

		expect(visibleStarFrame()).toEqual(EXPECTED_FRAMES[0]);
		const { star, logo } = animatedLayers();
		expect(star.opacity).toBe(1);
		expect(logo.opacity).toBe(0);
	});

	it("keeps both frames in the star box, fitted without cropping", async () => {
		await renderSplash();

		const images = starFrameImages().map(({ image }) => image.props);
		expect(images).toEqual([
			expect.objectContaining({ source: STAR_FRAME_A, resizeMode: "contain" }),
			expect.objectContaining({ source: STAR_FRAME_B, resizeMode: "contain" }),
		]);
	});

	it("flips through the nine star frames of the design in order", async () => {
		await renderSplash();

		await advanceTime(STAR_FRAME_MS / 2);
		const shownFrames = [visibleStarFrame()];
		for (let frame = 1; frame < EXPECTED_FRAMES.length; frame++) {
			await advanceTime(STAR_FRAME_MS);
			shownFrames.push(visibleStarFrame());
		}

		expect(shownFrames).toEqual(EXPECTED_FRAMES);
		expect(animatedLayers().logo.opacity).toBe(0);
	});

	it("swaps the last star frame for the full logo before leaving", async () => {
		await renderSplash();

		await advanceTime(SPLASH_DURATION_MS - FRAME_MARGIN_MS);

		const { star, logo } = animatedLayers();
		expect(star.opacity).toBe(0);
		expect(logo.opacity).toBe(1);
		expect(visibleStarFrame()).toEqual(EXPECTED_FRAMES[8]);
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

	it("skips the star frames and only shows the logo for an instant when reduce motion is on", async () => {
		isReduceMotionEnabled.mockResolvedValue(true);
		const { onFinish } = await renderSplash();

		// No meio do que seria o segundo quadro, a estrela ainda é a A: não houve troca.
		const secondFrameMidpointMs = STAR_FRAME_MS + STAR_FRAME_MS / 2;
		await advanceTime(secondFrameMidpointMs);
		expect(visibleStarFrame()).toEqual(EXPECTED_FRAMES[0]);
		expect(animatedLayers().logo.opacity).toBe(1);

		await advanceTime(
			REDUCED_MOTION_SPLASH_DURATION_MS -
				FRAME_MARGIN_MS -
				secondFrameMidpointMs,
		);
		const { star, logo } = animatedLayers();
		expect(visibleStarFrame()).toEqual(EXPECTED_FRAMES[0]);
		expect(star.opacity).toBe(0);
		expect(logo.opacity).toBe(1);
		expect(onFinish).not.toHaveBeenCalled();

		await advanceTime(2 * FRAME_MARGIN_MS);
		expect(onFinish).toHaveBeenCalledTimes(1);
	});

	it("does not animate the star when the reduce motion setting cannot be read", async () => {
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
		expect(visibleStarFrame()).toEqual(EXPECTED_FRAMES[0]);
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
