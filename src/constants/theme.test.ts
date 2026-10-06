import tailwindConfig from "../../tailwind.config.js";
import { Colors, FontFamily, Radius, Spacing, TextStyles } from "./theme";

const HEX_COLOR = /^#[0-9A-F]{6}$/;

const toPixels = (tokens: Record<string, number>) =>
	Object.fromEntries(
		Object.entries(tokens).map(([name, value]) => [name, `${value}px`]),
	);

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

	it("exposes the same font families as tailwind.config.js", () => {
		const families = Object.fromEntries(
			Object.entries(FontFamily).map(([name, family]) => [name, [family]]),
		);

		expect(tailwindTokens?.fontFamily).toEqual(families);
	});

	it("exposes the same text styles as tailwind.config.js", () => {
		const textStyles = Object.fromEntries(
			Object.entries(TextStyles).map(([name, style]) => [
				name,
				[
					`${style.fontSize}px`,
					{
						lineHeight: `${style.lineHeight}px`,
						letterSpacing: `${style.letterSpacing}px`,
					},
				],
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

	it("defines only the header title text style, as confirmed in the design", () => {
		expect(TextStyles).toEqual({
			"header-title": {
				fontFamily: "AlbertSans_500Medium",
				fontSize: 20,
				lineHeight: 20,
				letterSpacing: -0.082,
			},
		});
	});

	it("declares every color as a six-digit uppercase hex value", () => {
		for (const [name, value] of Object.entries(Colors)) {
			expect({ name, valid: HEX_COLOR.test(value) }).toEqual({
				name,
				valid: true,
			});
		}
	});

	it("keeps the documented brand colors", () => {
		expect(Colors["primary-dark"]).toBe("#134E4A");
		expect(Colors.primary).toBe("#0D9488");
		expect(Colors["surface-form"]).toBe("#F2F3FF");
	});

	it("keeps the spacing scale 2, 4, 8, 16, 24, 32, 64", () => {
		expect(Object.values(Spacing)).toEqual([2, 4, 8, 16, 24, 32, 64]);
	});

	it("defines only the pill radius", () => {
		expect(Radius).toEqual({ full: 9999 });
	});

	it("has no dark palette", () => {
		expect(Object.keys(Colors)).not.toContain("dark");
		expect(tailwindConfig).not.toHaveProperty("darkMode");
	});
});
