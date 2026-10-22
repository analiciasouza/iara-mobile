import { fireEvent, render, screen } from "@testing-library/react-native";
import Info from "lucide-react-native/icons/info";
import Tag from "lucide-react-native/icons/tag";

import { Colors, Sizes } from "@/constants/theme";

import { SettingsRow } from "./settings-row";

describe("SettingsRow", () => {
	it("is a link named by its label when it leads to another screen", async () => {
		const onPress = jest.fn();
		await render(
			<SettingsRow
				icon={Info}
				label="Sobre o Aplicativo"
				accessibilityRole="link"
				onPress={onPress}
			/>,
		);

		await fireEvent.press(
			screen.getByRole("link", { name: "Sobre o Aplicativo" }),
		);

		expect(onPress).toHaveBeenCalledTimes(1);
	});

	it("is a button when it acts on the same screen", async () => {
		await render(
			<SettingsRow
				icon={Info}
				label="Alterar Senha"
				accessibilityRole="button"
				onPress={jest.fn()}
			/>,
		);

		expect(
			screen.getByRole("button", { name: "Alterar Senha" }),
		).toBeOnTheScreen();
	});

	it("draws the icon before the label and the arrow after it, at the icon size", async () => {
		await render(
			<SettingsRow
				icon={Info}
				label="Sobre o Aplicativo"
				accessibilityRole="link"
				onPress={jest.fn()}
			/>,
		);

		const [icon, label, arrow] = screen.getByRole("link").children;

		expect(label).toHaveTextContent("Sobre o Aplicativo");
		for (const drawing of [icon, arrow]) {
			expect(drawing).toHaveProp("stroke", Colors.text);
			expect(drawing).toHaveStyle({ width: Sizes.icon, height: Sizes.icon });
		}
	});

	it("shows a read-only value, read together with the label", async () => {
		await render(<SettingsRow icon={Tag} label="Versão" value="1.0.0" />);

		const row = screen.getByLabelText("Versão: 1.0.0");

		expect(row).toHaveTextContent("Versão1.0.0");
		expect(screen.queryByRole("button")).toBeNull();
		expect(screen.queryByRole("link")).toBeNull();
	});
});
