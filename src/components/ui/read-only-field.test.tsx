import { render, screen } from "@testing-library/react-native";
import Link from "lucide-react-native/icons/link";

import { Colors, Sizes } from "@/constants/theme";

import { ReadOnlyField } from "./read-only-field";

describe("ReadOnlyField", () => {
	it("shows the label above the value", async () => {
		await render(<ReadOnlyField label="Turma" value="3º Médio B • Sala 14" />);

		expect(screen.getByText("Turma")).toBeOnTheScreen();
		expect(screen.getByText("3º Médio B • Sala 14")).toBeOnTheScreen();
	});

	it("is read as a single item, label and value together", async () => {
		await render(<ReadOnlyField label="Hora de Início" value="07:30" />);

		expect(screen.getByLabelText("Hora de Início: 07:30")).toBeOnTheScreen();
	});

	it("is not an editable control", async () => {
		await render(<ReadOnlyField label="Turma" value="3º Médio B" />);

		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.queryByDisplayValue("3º Médio B")).toBeNull();
	});

	it("draws the value in a box like the one of the form fields", async () => {
		await render(<ReadOnlyField label="Turma" value="3º Médio B" />);

		expect(screen.getByText("3º Médio B").parent).toHaveProp(
			"className",
			expect.stringContaining("rounded-field border border-border"),
		);
	});

	it("has only the value in the box when no icon is given", async () => {
		await render(<ReadOnlyField label="Turma" value="3º Médio B" />);

		expect(screen.getByText("3º Médio B").parent?.children).toHaveLength(1);
	});

	it("draws the given icon after the value, at the icon size", async () => {
		await render(
			<ReadOnlyField
				label="Plano de aula"
				value="Geopolítica da Guerra Fria"
				icon={Link}
			/>,
		);

		const [value, icon] =
			screen.getByText("Geopolítica da Guerra Fria").parent?.children ?? [];

		expect(value).toHaveTextContent("Geopolítica da Guerra Fria");
		expect(icon).toHaveProp("stroke", Colors.link);
		expect(icon).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
	});
});
