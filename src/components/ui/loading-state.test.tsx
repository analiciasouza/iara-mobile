import { render, screen } from "@testing-library/react-native";

import { LoadingState } from "./loading-state";
import { Skeleton } from "./skeleton";

const SKELETON_COLOR_CLASS = "bg-border";

type HostElement = ReturnType<typeof screen.getByRole>;

function skeletonsIn(element: HostElement) {
	return element.children.filter(
		(child) =>
			typeof child !== "string" &&
			String(child.props.className).split(" ").includes(SKELETON_COLOR_CLASS),
	);
}

describe("LoadingState", () => {
	it("is announced as content being loaded", async () => {
		await render(<LoadingState />);

		const loading = screen.getByRole("progressbar", { name: "Carregando" });

		expect(loading).toBeOnTheScreen();
		expect(loading).toBeBusy();
	});

	it("is announced with the given label", async () => {
		await render(<LoadingState label="Carregando aulas" />);

		expect(
			screen.getByRole("progressbar", { name: "Carregando aulas" }),
		).toBeOnTheScreen();
		expect(
			screen.queryByRole("progressbar", { name: "Carregando" }),
		).not.toBeOnTheScreen();
	});

	it("shows a generic list of blocks instead of a blank area by default", async () => {
		await render(<LoadingState />);

		expect(skeletonsIn(screen.getByRole("progressbar"))).toHaveLength(3);
	});

	it("shows the skeletons given by the screen in place of the generic ones", async () => {
		await render(
			<LoadingState>
				<Skeleton shape="line" />
			</LoadingState>,
		);

		const skeletons = skeletonsIn(screen.getByRole("progressbar"));

		expect(skeletons).toHaveLength(1);
		expect(skeletons[0]).toHaveProp(
			"className",
			expect.stringContaining("h-three"),
		);
	});
});
