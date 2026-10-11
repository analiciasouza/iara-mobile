import { render, screen } from "@testing-library/react-native";

import { MarkdownText } from "./markdown-text";

type HostElement = ReturnType<typeof screen.getByText>;

function classesOf(element: HostElement) {
	return String(element.props.className).split(" ");
}

describe("MarkdownText", () => {
	it("draws text without symbols as one ordinary paragraph", async () => {
		await render(<MarkdownText source="A respiração acalma a mente." />);

		const paragraph = screen.getByText("A respiração acalma a mente.");

		expect(classesOf(paragraph)).toEqual(
			expect.arrayContaining(["font-sans", "text-body", "text-text"]),
		);
		expect(screen.queryByRole("header")).toBeNull();
	});

	it("draws nothing for an empty text", async () => {
		await render(<MarkdownText source="" />);

		expect(screen.queryByText(/./)).toBeNull();
	});

	it("draws each paragraph on its own", async () => {
		await render(<MarkdownText source={"Primeiro.\n\nSegundo."} />);

		expect(screen.getByText("Primeiro.")).toBeOnTheScreen();
		expect(screen.getByText("Segundo.")).toBeOnTheScreen();
	});

	it("draws a title as a heading, in the title style", async () => {
		await render(<MarkdownText source="# Como respirar" />);

		const title = screen.getByRole("header", { name: "Como respirar" });

		expect(classesOf(title)).toEqual(
			expect.arrayContaining(["font-sans-semibold", "text-title"]),
		);
	});

	it("draws a subtitle as a heading too, in a smaller style", async () => {
		await render(<MarkdownText source="## Passo a passo" />);

		const subtitle = screen.getByRole("header", { name: "Passo a passo" });

		expect(classesOf(subtitle)).toEqual(
			expect.arrayContaining(["font-sans-semibold", "text-body"]),
		);
		expect(classesOf(subtitle)).not.toContain("text-title");
	});

	it("draws bold in the bold font and italic slanted, inside the same paragraph", async () => {
		await render(
			<MarkdownText source="Faça **três pausas** com *calma* e ***atenção***." />,
		);

		expect(
			screen.getByText("Faça três pausas com calma e atenção."),
		).toBeOnTheScreen();
		expect(classesOf(screen.getByText("três pausas"))).toEqual([
			"font-sans-bold",
		]);
		expect(classesOf(screen.getByText("calma"))).toEqual(["italic"]);
		expect(classesOf(screen.getByText("atenção"))).toEqual([
			"font-sans-bold",
			"italic",
		]);
	});

	it("draws a bulleted list with a marker the screen reader skips", async () => {
		await render(<MarkdownText source={"- Inspire\n- Solte o ar"} />);

		const markers = screen.getAllByText("•", { includeHiddenElements: true });

		expect(markers[0].parent?.parent).toHaveProp("accessibilityRole", "list");
		expect(screen.getByText("Inspire")).toBeOnTheScreen();
		expect(screen.getByText("Solte o ar")).toBeOnTheScreen();
		expect(markers).toHaveLength(2);
		expect(markers[0]).toHaveProp("accessible", false);
	});

	it("numbers the items of an ordered list", async () => {
		await render(<MarkdownText source={"1. Sente-se\n1. Feche os olhos"} />);

		expect(screen.getByText("1.")).toBeOnTheScreen();
		expect(screen.getByText("2.")).toBeOnTheScreen();
		expect(screen.getByText("Feche os olhos")).toBeOnTheScreen();
		expect(screen.queryByText("•")).toBeNull();
	});

	it("draws emphasis inside a list item", async () => {
		await render(<MarkdownText source="- **Inspire** pelo nariz" />);

		expect(screen.getByText("Inspire pelo nariz")).toBeOnTheScreen();
		expect(classesOf(screen.getByText("Inspire"))).toEqual(["font-sans-bold"]);
	});

	it("shows what it does not support as plain text", async () => {
		const source = "Veja [o guia](https://exemplo.br) e use `respirar()`.";
		await render(<MarkdownText source={source} />);

		expect(screen.getByText(source)).toBeOnTheScreen();
	});
});
