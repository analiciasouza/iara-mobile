import { fireEvent, render, screen } from "@testing-library/react-native";
import type { ComponentProps } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

import {
	DELETE_CONFIRMATION_TITLE,
	LessonPlanDeleteModal,
} from "./lesson-plan-delete-modal";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

function renderModal(
	props: Partial<ComponentProps<typeof LessonPlanDeleteModal>> = {},
) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<LessonPlanDeleteModal
				plan={{ title: "Geopolítica da Guerra Fria" }}
				isDeleting={false}
				canDelete
				onConfirm={jest.fn()}
				onCancel={jest.fn()}
				{...props}
			/>
		</SafeAreaProvider>,
	);
}

describe("LessonPlanDeleteModal", () => {
	it("asks for confirmation naming the plan", async () => {
		await renderModal();

		expect(
			screen.getByRole("header", { name: DELETE_CONFIRMATION_TITLE }),
		).toBeOnTheScreen();
		expect(
			screen.getByText(
				"O plano “Geopolítica da Guerra Fria” será excluído. Esta ação não pode ser desfeita.",
			),
		).toBeOnTheScreen();
	});

	it("confirms from Excluir and cancels from Cancelar", async () => {
		const onConfirm = jest.fn();
		const onCancel = jest.fn();
		await renderModal({ onConfirm, onCancel });

		await fireEvent.press(screen.getByRole("button", { name: "Excluir" }));
		await fireEvent.press(screen.getByRole("button", { name: "Cancelar" }));

		expect(onConfirm).toHaveBeenCalledTimes(1);
		expect(onCancel).toHaveBeenCalledTimes(1);
	});

	it("shows progress on Excluir while deleting", async () => {
		await renderModal({ isDeleting: true });

		expect(screen.getByRole("button", { name: "Excluir" })).toBeBusy();
	});

	it("disables Excluir when deleting is not possible", async () => {
		const onConfirm = jest.fn();
		await renderModal({ canDelete: false, onConfirm });

		const deleteButton = screen.getByRole("button", { name: "Excluir" });
		await fireEvent.press(deleteButton);

		expect(deleteButton).toBeDisabled();
		expect(onConfirm).not.toHaveBeenCalled();
	});
});
