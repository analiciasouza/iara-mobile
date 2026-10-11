import { render, screen } from "@testing-library/react-native";

import { PdfPreviewCard, pdfSummaryLabel } from "./pdf-preview-card";

describe("pdfSummaryLabel", () => {
	it("joins the page count and the size", () => {
		expect(pdfSummaryLabel(8, "2,4 MB")).toBe("PDF – 8 páginas • 2,4 MB");
	});

	it("uses the singular for a single page", () => {
		expect(pdfSummaryLabel(1, "300 KB")).toBe("PDF – 1 página • 300 KB");
	});
});

describe("PdfPreviewCard", () => {
	beforeEach(async () => {
		await render(
			<PdfPreviewCard
				name="Guia de Hábitos Saudáveis"
				pageCount={8}
				sizeLabel="2,4 MB"
				previewPage={1}
			/>,
		);
	});

	it("shows the name, the pages and the size of the file", () => {
		expect(screen.getByText("Guia de Hábitos Saudáveis")).toBeOnTheScreen();
		expect(screen.getByText("PDF – 8 páginas • 2,4 MB")).toBeOnTheScreen();
	});

	it("shows the pagination of the thumbnail, read in full by the screen reader", () => {
		expect(screen.getByText("1/8")).toBeOnTheScreen();
		expect(screen.getByLabelText("Página 1 de 8")).toBeOnTheScreen();
	});

	it("has nothing to press: opening the file is up to the screen", () => {
		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.queryByRole("link")).toBeNull();
	});
});
