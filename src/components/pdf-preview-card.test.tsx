import { render, screen } from "@testing-library/react-native";

import { PdfPreviewCard, pdfSummaryLabel } from "./pdf-preview-card";

const NAME = "Guia de Hábitos Saudáveis";
const SIZE_BYTES = 2_400_000;

describe("pdfSummaryLabel", () => {
	it("joins the page count and the size", () => {
		expect(pdfSummaryLabel(8, SIZE_BYTES)).toBe("PDF – 8 páginas • 2,4 MB");
	});

	it("uses the singular for a single page", () => {
		expect(pdfSummaryLabel(1, 300_000)).toBe("PDF – 1 página • 300 KB");
	});

	it("leaves out the pages when the backend does not know them", () => {
		expect(pdfSummaryLabel(null, SIZE_BYTES)).toBe("PDF – 2,4 MB");
	});

	it("leaves out the size when the backend does not know it", () => {
		expect(pdfSummaryLabel(8, null)).toBe("PDF – 8 páginas");
	});

	it("is just the file kind when neither is known", () => {
		expect(pdfSummaryLabel(null, null)).toBe("PDF");
	});
});

describe("PdfPreviewCard", () => {
	it("shows the name, the pages and the size of the file", async () => {
		await render(
			<PdfPreviewCard name={NAME} pageCount={8} sizeBytes={SIZE_BYTES} />,
		);

		expect(screen.getByText(NAME)).toBeOnTheScreen();
		expect(screen.getByText("PDF – 8 páginas • 2,4 MB")).toBeOnTheScreen();
	});

	it("shows the pagination of the thumbnail, read in full by the screen reader", async () => {
		await render(
			<PdfPreviewCard name={NAME} pageCount={8} sizeBytes={SIZE_BYTES} />,
		);

		expect(screen.getByText("1/8")).toBeOnTheScreen();
		expect(screen.getByLabelText("Página 1 de 8")).toBeOnTheScreen();
	});

	it("hides the pagination of the thumbnail without the page count", async () => {
		await render(
			<PdfPreviewCard name={NAME} pageCount={null} sizeBytes={SIZE_BYTES} />,
		);

		expect(screen.getByText("PDF – 2,4 MB")).toBeOnTheScreen();
		expect(screen.queryByText(/^1\//)).toBeNull();
		expect(screen.queryByLabelText(/^Página 1 de/)).toBeNull();
	});

	it("shows only the file kind when neither detail is known", async () => {
		await render(
			<PdfPreviewCard name={NAME} pageCount={null} sizeBytes={null} />,
		);

		expect(screen.getByText("PDF")).toBeOnTheScreen();
	});

	it("has nothing to press: opening the file is up to the screen", async () => {
		await render(
			<PdfPreviewCard name={NAME} pageCount={8} sizeBytes={SIZE_BYTES} />,
		);

		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.queryByRole("link")).toBeNull();
	});
});
