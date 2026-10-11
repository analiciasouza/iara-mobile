import { fireEvent, render, screen } from "@testing-library/react-native";

import { ShortcutLink } from "./shortcut-link";

const LABEL = "Minhas aulas";

function classesOfLink() {
	return String(screen.getByRole("link").props.className).split(" ");
}

describe("ShortcutLink", () => {
	it("is a link named by its label", async () => {
		await render(<ShortcutLink label={LABEL} onPress={jest.fn()} />);

		expect(screen.getByRole("link", { name: LABEL })).toBeOnTheScreen();
		expect(screen.getByText(LABEL)).toBeOnTheScreen();
	});

	it("is a primary pill by default", async () => {
		await render(<ShortcutLink label={LABEL} onPress={jest.fn()} />);

		expect(classesOfLink()).toEqual(
			expect.arrayContaining(["bg-primary", "rounded-full"]),
		);
	});

	it("uses the accent color for the accent tone", async () => {
		await render(
			<ShortcutLink
				label="Minhas atividades"
				tone="accent"
				onPress={jest.fn()}
			/>,
		);

		expect(classesOfLink()).toContain("bg-accent");
		expect(classesOfLink()).not.toContain("bg-primary");
	});

	it("has a touch area of at least 44pt", async () => {
		await render(<ShortcutLink label={LABEL} onPress={jest.fn()} />);

		expect(classesOfLink()).toContain("min-h-touch");
	});

	it("calls the action when pressed", async () => {
		const onPress = jest.fn();
		await render(<ShortcutLink label={LABEL} onPress={onPress} />);

		await fireEvent.press(screen.getByRole("link", { name: LABEL }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});
});
