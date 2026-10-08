import { fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import { Chip, type ChipTone } from "./chip";

type HostElement = ReturnType<typeof screen.getByText>;

function classesOf(element: HostElement | null | undefined) {
	return String(element?.props.className).split(" ");
}

function pillOf(label: string) {
	return screen.getByText(label).parent;
}

const TONES: { tone: ChipTone; backgroundClass: string }[] = [
	{ tone: "success", backgroundClass: "bg-status-success" },
	{ tone: "warning", backgroundClass: "bg-status-warning" },
	{ tone: "error", backgroundClass: "bg-status-error" },
];

const FILTERS = ["Todas", "Com aula", "Avulsas"];

function FilterRow() {
	const [selectedFilter, setSelectedFilter] = useState(FILTERS[0]);

	return FILTERS.map((filter) => (
		<Chip
			key={filter}
			variant="filter"
			label={filter}
			selected={filter === selectedFilter}
			onPress={() => setSelectedFilter(filter)}
		/>
	));
}

describe("Chip", () => {
	describe("filter", () => {
		it("is a button named by its label, not selected", async () => {
			await render(
				<Chip
					variant="filter"
					label="História"
					selected={false}
					onPress={jest.fn()}
				/>,
			);

			const chip = screen.getByRole("button", {
				name: "História",
				selected: false,
			});

			expect(chip).not.toBeSelected();
			expect(screen.getByText("História")).toBeOnTheScreen();
		});

		it("exposes the selected state", async () => {
			await render(
				<Chip variant="filter" label="Todos" selected onPress={jest.fn()} />,
			);

			expect(
				screen.getByRole("button", { name: "Todos", selected: true }),
			).toBeSelected();
		});

		it("calls the action when pressed", async () => {
			const onPress = jest.fn();
			await render(
				<Chip
					variant="filter"
					label="História"
					selected={false}
					onPress={onPress}
				/>,
			);

			await fireEvent.press(screen.getByRole("button", { name: "História" }));

			expect(onPress).toHaveBeenCalledTimes(1);
		});

		it("draws the unselected pill in the neutral chip color with dark text", async () => {
			await render(
				<Chip
					variant="filter"
					label="História"
					selected={false}
					onPress={jest.fn()}
				/>,
			);

			expect(classesOf(pillOf("História"))).toEqual(
				expect.arrayContaining(["rounded-full", "bg-chip-neutral"]),
			);
			expect(classesOf(pillOf("História"))).not.toContain("bg-accent");
			expect(classesOf(screen.getByText("História"))).toEqual(
				expect.arrayContaining(["text-caption", "text-text"]),
			);
		});

		it("draws the selected pill in the accent color, keeping the dark text for contrast", async () => {
			await render(
				<Chip variant="filter" label="Todos" selected onPress={jest.fn()} />,
			);

			expect(classesOf(pillOf("Todos"))).toContain("bg-accent");
			expect(classesOf(pillOf("Todos"))).not.toContain("bg-chip-neutral");
			expect(classesOf(screen.getByText("Todos"))).toContain("text-text");
			expect(classesOf(screen.getByText("Todos"))).not.toContain(
				"text-on-primary",
			);
		});

		it("has a touch area of at least 44pt around the smaller pill", async () => {
			await render(
				<Chip variant="filter" label="Todos" selected onPress={jest.fn()} />,
			);

			const chip = screen.getByRole("button", { name: "Todos" });

			expect(classesOf(chip)).toEqual(
				expect.arrayContaining(["min-h-touch", "min-w-touch"]),
			);
			expect(classesOf(pillOf("Todos"))).not.toContain("min-h-touch");
		});

		it("moves the selection when the owner stores the pressed filter", async () => {
			await render(<FilterRow />);

			await fireEvent.press(screen.getByRole("button", { name: "Avulsas" }));

			const selectedChips = screen.getAllByRole("button", { selected: true });

			expect(selectedChips).toHaveLength(1);
			expect(selectedChips[0]).toHaveProp("accessibilityLabel", "Avulsas");
		});
	});

	describe("status", () => {
		it.each(TONES)(
			"draws the $tone tone on its status color, with the status in text",
			async ({ tone, backgroundClass }) => {
				await render(<Chip variant="status" label="Concluído" tone={tone} />);

				const statusBackgrounds = classesOf(pillOf("Concluído")).filter(
					(className) => className.startsWith("bg-"),
				);

				expect(statusBackgrounds).toEqual([backgroundClass]);
				expect(classesOf(screen.getByText("Concluído"))).toContain("text-text");
			},
		);

		it("is not interactive", async () => {
			await render(<Chip variant="status" label="Concluído" tone="success" />);

			expect(screen.queryByRole("button")).not.toBeOnTheScreen();
			expect(classesOf(pillOf("Concluído"))).toContain("rounded-full");
		});
	});

	describe("tag", () => {
		it("draws the label on the tag color", async () => {
			await render(<Chip variant="tag" label="Saúde mental" />);

			const tagBackgrounds = classesOf(pillOf("Saúde mental")).filter(
				(className) => className.startsWith("bg-"),
			);

			expect(tagBackgrounds).toEqual(["bg-chip-tag"]);
			expect(classesOf(screen.getByText("Saúde mental"))).toContain(
				"text-text",
			);
		});

		it("is not interactive", async () => {
			await render(<Chip variant="tag" label="Saúde mental" />);

			expect(screen.queryByRole("button")).not.toBeOnTheScreen();
		});
	});
});
