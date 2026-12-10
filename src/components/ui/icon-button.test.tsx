import { fireEvent, render, screen } from "@testing-library/react-native";
import Pencil from "lucide-react-native/icons/pencil";

import { Colors, Sizes } from "@/constants/theme";

import { IconButton } from "./icon-button";

function iconOf(button: ReturnType<typeof screen.getByRole>) {
	return button.children[0];
}

describe("IconButton", () => {
	it("is a button announced by the given label", async () => {
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={jest.fn()}
			/>,
		);

		expect(screen.getByRole("button", { name: "Editar" })).toBeOnTheScreen();
	});

	it("calls the action when pressed", async () => {
		const onPress = jest.fn();
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={onPress}
			/>,
		);

		await fireEvent.press(screen.getByRole("button", { name: "Editar" }));

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("is enabled unless told otherwise", async () => {
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={jest.fn()}
			/>,
		);

		expect(screen.getByRole("button", { name: "Editar" })).toBeEnabled();
	});

	it("exposes the disabled state and ignores the press when disabled", async () => {
		const onPress = jest.fn();
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={onPress}
				disabled
			/>,
		);

		const button = screen.getByRole("button", {
			name: "Editar",
			disabled: true,
		});
		await fireEvent.press(button);

		expect(button).toBeDisabled();
		expect(onPress).not.toHaveBeenCalled();
	});

	it("draws the icon at the icon size, in the text color by default", async () => {
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={jest.fn()}
			/>,
		);

		const icon = iconOf(screen.getByRole("button", { name: "Editar" }));

		expect(icon).toHaveProp("stroke", Colors.text);
		expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});

	it("draws the icon in the color of the given token", async () => {
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={jest.fn()}
				color="destructive"
			/>,
		);

		const icon = iconOf(screen.getByRole("button", { name: "Editar" }));

		expect(icon).toHaveProp("stroke", Colors.destructive);
	});

	describe("filled variant", () => {
		it("is a primary circle of the minimum touch size", async () => {
			await render(
				<IconButton
					icon={Pencil}
					variant="filled"
					accessibilityLabel="Editar aula"
					onPress={jest.fn()}
				/>,
			);

			expect(screen.getByRole("button", { name: "Editar aula" })).toHaveProp(
				"className",
				expect.stringContaining("size-touch rounded-full bg-primary"),
			);
		});

		it("draws the icon in the color that goes over primary", async () => {
			await render(
				<IconButton
					icon={Pencil}
					variant="filled"
					accessibilityLabel="Editar aula"
					onPress={jest.fn()}
				/>,
			);

			const icon = iconOf(screen.getByRole("button", { name: "Editar aula" }));

			expect(icon).toHaveProp("stroke", Colors["on-primary"]);
			expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
		});

		it("still takes the color of a given token", async () => {
			await render(
				<IconButton
					icon={Pencil}
					variant="filled"
					color="text"
					accessibilityLabel="Editar aula"
					onPress={jest.fn()}
				/>,
			);

			expect(
				iconOf(screen.getByRole("button", { name: "Editar aula" })),
			).toHaveProp("stroke", Colors.text);
		});

		it("calls the action when pressed", async () => {
			const onPress = jest.fn();
			await render(
				<IconButton
					icon={Pencil}
					variant="filled"
					accessibilityLabel="Editar aula"
					onPress={onPress}
				/>,
			);

			await fireEvent.press(
				screen.getByRole("button", { name: "Editar aula" }),
			);

			expect(onPress).toHaveBeenCalledTimes(1);
		});
	});

	it("has no background in the plain variant", async () => {
		await render(
			<IconButton
				icon={Pencil}
				accessibilityLabel="Editar"
				onPress={jest.fn()}
			/>,
		);

		const classes = String(
			screen.getByRole("button", { name: "Editar" }).props.className,
		);

		expect(classes).toContain("min-h-touch min-w-touch");
		expect(classes).not.toContain("bg-primary");
	});
});
