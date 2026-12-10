import { fireEvent, render, screen } from "@testing-library/react-native";

import { instantAt } from "@/test-support/lesson-fixtures";

import { HistoryItem } from "./history-item";

const TITLE = "Atividade de Português";

function renderItem(props: Partial<Parameters<typeof HistoryItem>[0]> = {}) {
	return render(
		<HistoryItem
			title={TITLE}
			typeLabel="Plano de aula"
			// 14 de setembro de 2026, 23h30 no relógio local: a data não pode virar o dia seguinte.
			createdAt={instantAt(0, 23, 30)}
			onViewPress={jest.fn()}
			onDeletePress={jest.fn()}
			{...props}
		/>,
	);
}

describe("HistoryItem", () => {
	it("shows the title, the type and the local creation date", async () => {
		await renderItem();

		expect(screen.getByText(TITLE)).toBeOnTheScreen();
		expect(screen.getByText("Plano de aula")).toBeOnTheScreen();
		expect(screen.getByText("Data de criação: 14/09/2026")).toBeOnTheScreen();
	});

	it("opens the item from the eye, named after the item", async () => {
		const onViewPress = jest.fn();
		await renderItem({ onViewPress });

		await fireEvent.press(
			screen.getByRole("button", { name: `Ver: ${TITLE}` }),
		);

		expect(onViewPress).toHaveBeenCalledTimes(1);
	});

	it("asks to delete the item from the trash, named after the item", async () => {
		const onDeletePress = jest.fn();
		await renderItem({ onDeletePress });

		await fireEvent.press(
			screen.getByRole("button", { name: `Excluir: ${TITLE}` }),
		);

		expect(onDeletePress).toHaveBeenCalledTimes(1);
	});

	it("keeps the trash enabled by default", async () => {
		await renderItem();

		expect(
			screen.getByRole("button", { name: `Excluir: ${TITLE}` }),
		).toBeEnabled();
	});

	it("disables the trash when deleting is not possible", async () => {
		const onDeletePress = jest.fn();
		await renderItem({ onDeletePress, isDeleteDisabled: true });

		const trash = screen.getByRole("button", { name: `Excluir: ${TITLE}` });
		await fireEvent.press(trash);

		expect(trash).toBeDisabled();
		expect(onDeletePress).not.toHaveBeenCalled();
		expect(screen.getByRole("button", { name: `Ver: ${TITLE}` })).toBeEnabled();
	});
});
