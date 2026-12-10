import { render, screen } from "@testing-library/react-native";
import type { ReactElement } from "react";

import { Skeleton } from "./skeleton";

// O skeleton não tem papel, rótulo nem texto: é a raiz do que foi renderizado.
async function renderSkeleton(element: ReactElement) {
	await render(element);
	const skeleton = screen.root;
	if (!skeleton) {
		throw new Error("The skeleton was not rendered");
	}
	return {
		skeleton,
		classes: String(skeleton.props.className).split(" "),
	};
}

describe("Skeleton", () => {
	it("is a card-sized block by default", async () => {
		const { classes } = await renderSkeleton(<Skeleton />);

		expect(classes).toEqual(
			expect.arrayContaining(["h-six", "rounded-card", "self-stretch"]),
		);
	});

	it("is as thin as a line of text in the line shape", async () => {
		const { classes } = await renderSkeleton(<Skeleton shape="line" />);

		expect(classes).toEqual(
			expect.arrayContaining(["h-three", "rounded-field"]),
		);
		expect(classes).not.toContain("h-six");
	});

	it("is drawn with a theme color", async () => {
		const { classes } = await renderSkeleton(<Skeleton />);

		expect(classes).toContain("bg-border");
	});

	it("stays out of the accessibility tree", async () => {
		const { skeleton } = await renderSkeleton(<Skeleton />);

		expect(skeleton).toHaveProp("accessible", false);
		expect(skeleton).toHaveProp("importantForAccessibility", "no");
	});
});
