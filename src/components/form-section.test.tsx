import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { FormSection } from "./form-section";

const TITLE = "Informações Básicas";

function contentBox() {
	return screen.getByText("Campo").parent;
}

describe("FormSection", () => {
	it("shows the title as a header, above the content", async () => {
		await render(
			<FormSection title="Vincular Plano de aula">
				<Text>Campo</Text>
			</FormSection>,
		);

		expect(
			screen.getByRole("header", { name: "Vincular Plano de aula" }),
		).toBeOnTheScreen();
		expect(screen.getByText("Campo")).toBeOnTheScreen();
	});

	it("has no asterisk unless required", async () => {
		await render(
			<FormSection title={TITLE}>
				<Text>Campo</Text>
			</FormSection>,
		);

		expect(screen.getByRole("header")).toHaveTextContent(TITLE);
		expect(screen.queryByText("*", { exact: false })).toBeNull();
	});

	it("shows the asterisk and says the word to the screen reader when required", async () => {
		await render(
			<FormSection title={TITLE} required>
				<Text>Campo</Text>
			</FormSection>,
		);

		const header = screen.getByRole("header", {
			name: `${TITLE}, obrigatório`,
		});

		expect(header).toHaveTextContent(`${TITLE} *`);
		expect(screen.getByText(" *")).toHaveProp(
			"className",
			expect.stringContaining("text-error"),
		);
	});

	it("puts the content in the form block by default", async () => {
		await render(
			<FormSection title={TITLE}>
				<Text>Campo</Text>
			</FormSection>,
		);

		expect(contentBox()).toHaveProp(
			"className",
			expect.stringContaining("rounded-card bg-surface-form"),
		);
	});

	it("leaves the content over the screen background when not boxed", async () => {
		await render(
			<FormSection title={TITLE} boxed={false}>
				<Text>Campo</Text>
			</FormSection>,
		);

		expect(contentBox()).toHaveProp(
			"className",
			expect.not.stringContaining("bg-surface-form"),
		);
	});

	it("draws only the block, with no header, when it has no title", async () => {
		await render(
			<FormSection>
				<Text>Campo</Text>
			</FormSection>,
		);

		expect(screen.queryByRole("header")).toBeNull();
		expect(contentBox()).toHaveProp(
			"className",
			expect.stringContaining("rounded-card bg-surface-form"),
		);
	});
});
