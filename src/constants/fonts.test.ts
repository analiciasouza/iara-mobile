import { AppFonts } from "./fonts";
import { FontFamily } from "./theme";

describe("app fonts", () => {
	it("registers one font file under each family name of the theme", () => {
		expect(Object.keys(AppFonts).sort()).toEqual(
			Object.values(FontFamily).sort(),
		);
	});

	it("points every family to a bundled font asset", () => {
		for (const [family, asset] of Object.entries(AppFonts)) {
			expect({ family, bundled: typeof asset === "number" }).toEqual({
				family,
				bundled: true,
			});
		}
	});
});
