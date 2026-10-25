import tailwindConfig from "../../tailwind.config.js";
import {
	Colors,
	FontFamily,
	Radius,
	Sizes,
	Spacing,
	type TextStyleDefinition,
	TextStyles,
} from "./theme";

const HEX_COLOR = /^#[0-9A-F]{6}$/;
const HALF_OPACITY_ALPHA = "80";
// A película é a única cor com canal alfa; todas as outras são opacas.
const TRANSLUCENT_COLORS = ["scrim"];
const DIMENSION_KEYS = [
	"height",
	"width",
	"minHeight",
	"minWidth",
	"size",
] as const;

const toPixels = (tokens: Record<string, number>) =>
	Object.fromEntries(
		Object.entries(tokens).map(([name, value]) => [name, `${value}px`]),
	);

const toTailwindFontSize = (style: TextStyleDefinition) => {
	const lineHeight = { lineHeight: `${style.lineHeight}px` };

	if (style.letterSpacing === undefined) {
		return [`${style.fontSize}px`, lineHeight];
	}

	return [
		`${style.fontSize}px`,
		{ ...lineHeight, letterSpacing: `${style.letterSpacing}px` },
	];
};

describe("theme tokens", () => {
	const tailwindTokens = tailwindConfig.theme?.extend;

	it("exposes the same colors as tailwind.config.js", () => {
		expect(tailwindTokens?.colors).toEqual(Colors);
	});

	it("exposes the same spacing scale as tailwind.config.js", () => {
		expect(tailwindTokens?.spacing).toEqual(toPixels(Spacing));
	});

	it("exposes the same radii as tailwind.config.js", () => {
		expect(tailwindTokens?.borderRadius).toEqual(toPixels(Radius));
	});

	it.each(DIMENSION_KEYS)(
		"exposes the same component sizes under the %s key of tailwind.config.js",
		(dimensionKey) => {
			expect(tailwindTokens?.[dimensionKey]).toEqual(toPixels(Sizes));
		},
	);

	it("exposes the same font families as tailwind.config.js", () => {
		const families = Object.fromEntries(
			Object.entries(FontFamily).map(([name, family]) => [name, [family]]),
		);

		expect(tailwindTokens?.fontFamily).toEqual(families);
	});

	it("exposes the same text styles as tailwind.config.js", () => {
		const textStyles = Object.fromEntries(
			Object.entries<TextStyleDefinition>(TextStyles).map(([name, style]) => [
				name,
				toTailwindFontSize(style),
			]),
		);

		expect(tailwindTokens?.fontSize).toEqual(textStyles);
	});

	it("maps one Albert Sans file to each weight", () => {
		expect(FontFamily).toEqual({
			sans: "AlbertSans_400Regular",
			"sans-medium": "AlbertSans_500Medium",
			"sans-semibold": "AlbertSans_600SemiBold",
			"sans-bold": "AlbertSans_700Bold",
		});
	});

	it("keeps the header title text style confirmed in Figma", () => {
		expect(TextStyles["header-title"]).toEqual({
			fontFamily: "AlbertSans_500Medium",
			fontSize: 20,
			lineHeight: 20,
			letterSpacing: -0.082,
		});
	});

	it("defines the confirmed text styles, each with the family of its weight", () => {
		expect(TextStyles).toEqual({
			"header-title": expect.any(Object),
			title: {
				fontFamily: "AlbertSans_600SemiBold",
				fontSize: 18,
				lineHeight: 24,
			},
			body: {
				fontFamily: "AlbertSans_400Regular",
				fontSize: 16,
				lineHeight: 24,
			},
			button: {
				fontFamily: "AlbertSans_600SemiBold",
				fontSize: 16,
				lineHeight: 20,
			},
			label: {
				fontFamily: "AlbertSans_500Medium",
				fontSize: 14,
				lineHeight: 20,
			},
			input: {
				fontFamily: "AlbertSans_400Regular",
				fontSize: 14,
				lineHeight: 20,
			},
			caption: {
				fontFamily: "AlbertSans_400Regular",
				fontSize: 12,
				lineHeight: 16,
			},
		});
	});

	it("declares every opaque color as a six-digit uppercase hex value", () => {
		const opaqueColors = Object.entries(Colors).filter(
			([name]) => !TRANSLUCENT_COLORS.includes(name),
		);

		expect(opaqueColors).toHaveLength(
			Object.keys(Colors).length - TRANSLUCENT_COLORS.length,
		);
		for (const [name, value] of opaqueColors) {
			expect({ name, valid: HEX_COLOR.test(value) }).toEqual({
				name,
				valid: true,
			});
		}
	});

	it("keeps the documented brand colors", () => {
		expect(Colors["primary-dark"]).toBe("#134E4A");
		expect(Colors["surface-form"]).toBe("#F2F3FF");
	});

	it("uses the colors adjusted for contrast against white", () => {
		expect(Colors.primary).toBe("#0B7F75");
		expect(Colors["text-muted"]).toBe("#6B6880");
	});

	it("defines the neutral button and the field border colors", () => {
		expect(Colors.neutral).toBe("#535757");
		expect(Colors.border).toBe("#E0E0E0");
	});

	it("defines the scrim as the text color at half opacity", () => {
		expect(Colors.scrim).toBe(`${Colors.text}${HALF_OPACITY_ALPHA}`);
	});

	it("keeps the spacing scale 2, 4, 8, 16, 24, 32, 64", () => {
		expect(Object.values(Spacing)).toEqual([2, 4, 8, 16, 24, 32, 64]);
	});

	it("defines the field, card and pill radii", () => {
		expect(Radius).toEqual({ field: 8, card: 12, full: 9999 });
	});

	it("defines the confirmed component sizes", () => {
		expect(Sizes).toEqual({
			field: 44,
			button: 48,
			"tab-bar": 64,
			"tab-indicator": 44,
			icon: 24,
			header: 88,
			"header-curve": 20,
			touch: 44,
			"logo-width": expect.any(Number),
			"logo-height": expect.any(Number),
			"splash-star-width": expect.any(Number),
			"splash-star-height": expect.any(Number),
		});
	});

	it("sizes the logo as its 1x image file, 207 by 63", () => {
		expect(Sizes["logo-width"]).toBe(207);
		expect(Sizes["logo-height"]).toBe(63);
	});

	it("sizes the splash star as its 1x image file, 76 by 88, the width of the native splash", () => {
		expect(Sizes["splash-star-width"]).toBe(76);
		expect(Sizes["splash-star-height"]).toBe(88);
	});

	it("keeps component sizes out of the spacing scale", () => {
		const spacingNames = Object.keys(Spacing);
		const tailwindSpacingNames = Object.keys(tailwindTokens?.spacing ?? {});

		for (const sizeName of Object.keys(Sizes)) {
			expect(spacingNames).not.toContain(sizeName);
			expect(tailwindSpacingNames).not.toContain(sizeName);
		}
	});

	it("has no dark palette", () => {
		expect(Object.keys(Colors)).not.toContain("dark");
		expect(tailwindConfig).not.toHaveProperty("darkMode");
	});
});
