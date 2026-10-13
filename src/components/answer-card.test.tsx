import { fireEvent, render, screen } from "@testing-library/react-native";
import { TextInput } from "react-native";

import { AnswerCard } from "./answer-card";

const LABEL = "Disciplina";

describe("AnswerCard", () => {
	it("shows the question as the label of a text field", async () => {
		await render(<AnswerCard label={LABEL} value="" />);

		expect(screen.getByText(LABEL)).toBeOnTheScreen();
		expect(screen.getByLabelText(LABEL)).toBeOnTheScreen();
	});

	it("invites to answer with the placeholder of the design", async () => {
		await render(<AnswerCard label={LABEL} value="" />);

		expect(
			screen.getByPlaceholderText("digite sua resposta"),
		).toBeOnTheScreen();
	});

	it("accepts another placeholder", async () => {
		await render(
			<AnswerCard label={LABEL} value="" placeholder="Ex.: Biologia" />,
		);

		expect(screen.getByPlaceholderText("Ex.: Biologia")).toBeOnTheScreen();
	});

	it("shows the answer and reports what is typed", async () => {
		const onChangeText = jest.fn();
		await render(
			<AnswerCard label={LABEL} value="Biologia" onChangeText={onChangeText} />,
		);

		await fireEvent.changeText(screen.getByLabelText(LABEL), "Química");

		expect(screen.getByDisplayValue("Biologia")).toBeOnTheScreen();
		expect(onChangeText).toHaveBeenCalledWith("Química");
	});

	it("shows the error of the answer and reads it with the field", async () => {
		await render(
			<AnswerCard label={LABEL} value="" error="Informe a disciplina" />,
		);

		expect(screen.getByText("Informe a disciplina")).toBeOnTheScreen();
		expect(screen.getByLabelText(LABEL)).toHaveProp(
			"accessibilityHint",
			"Informe a disciplina",
		);
	});

	it("moves the cursor to the field when the pencil is pressed", async () => {
		const focus = jest.spyOn(TextInput.prototype, "focus");
		await render(<AnswerCard label={LABEL} value="" />);

		await fireEvent.press(
			screen.getByRole("button", { name: `Editar: ${LABEL}` }),
		);

		expect(focus).toHaveBeenCalledTimes(1);
		focus.mockRestore();
	});
});
