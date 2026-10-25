import { fireEvent, render, screen } from "@testing-library/react-native";
import { createRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, type TextInputInstance } from "react-native";

import { Colors } from "@/constants/theme";

import { TextField } from "./text-field";

type HostElement = ReturnType<typeof screen.getByLabelText>;

function boxClassesOf(input: HostElement) {
	return String(input.parent?.props.className).split(" ");
}

type LessonForm = { subject: string };

const REQUIRED_SUBJECT_MESSAGE = "Informe o nome da disciplina";
const API_SUBJECT_MESSAGE = "Disciplina já cadastrada nesta turma";

type LessonFormExampleProps = {
	onValidSubmit: (form: LessonForm) => void;
	onInputMount?: (input: TextInputInstance | null) => void;
};

function LessonFormExample({
	onValidSubmit,
	onInputMount,
}: LessonFormExampleProps) {
	const { control, handleSubmit, setError, setFocus } = useForm<LessonForm>({
		defaultValues: { subject: "" },
	});

	return (
		<>
			<Controller
				control={control}
				name="subject"
				rules={{ required: REQUIRED_SUBJECT_MESSAGE }}
				render={({ field, fieldState }) => (
					<TextField
						ref={(input) => {
							field.ref(input);
							onInputMount?.(input);
						}}
						label="Nome da disciplina"
						required
						value={field.value}
						onChangeText={field.onChange}
						onBlur={field.onBlur}
						error={fieldState.error?.message}
					/>
				)}
			/>
			<Pressable
				accessibilityRole="button"
				onPress={() => handleSubmit(onValidSubmit)()}
			>
				<Text>Criar aula</Text>
			</Pressable>
			<Pressable
				accessibilityRole="button"
				onPress={() => setError("subject", { message: API_SUBJECT_MESSAGE })}
			>
				<Text>Simular erro da API</Text>
			</Pressable>
			<Pressable accessibilityRole="button" onPress={() => setFocus("subject")}>
				<Text>Focar disciplina</Text>
			</Pressable>
		</>
	);
}

describe("TextField", () => {
	it("shows the label and announces it on the input", async () => {
		await render(<TextField label="Turma" />);

		expect(screen.getByText("Turma")).toBeOnTheScreen();
		expect(screen.getByLabelText("Turma")).toBeOnTheScreen();
	});

	it("tells the screen reader in words that the field is required", async () => {
		await render(<TextField label="Turma" required />);

		expect(screen.getByText("Turma *")).toBeOnTheScreen();
		expect(screen.getByLabelText("Turma, obrigatório")).toBeOnTheScreen();
	});

	it("shows and announces the optional mark", async () => {
		await render(<TextField label="Descrição" optional />);

		expect(screen.getByText("Descrição (opcional)")).toBeOnTheScreen();
		expect(screen.getByLabelText("Descrição, opcional")).toBeOnTheScreen();
	});

	it("uses the outlined box by default", async () => {
		await render(<TextField label="Turma" />);

		expect(boxClassesOf(screen.getByLabelText("Turma"))).toEqual(
			expect.arrayContaining(["border-border", "bg-background"]),
		);
	});

	it("uses the filled box of the authentication screens when asked", async () => {
		await render(<TextField label="Digite seu e-mail" variant="filled" />);

		const boxClasses = boxClassesOf(screen.getByLabelText("Digite seu e-mail"));

		expect(boxClasses).toContain("bg-surface-input");
		expect(boxClasses).not.toContain("border");
	});

	it("shows the placeholder in the muted text color", async () => {
		await render(
			<TextField label="Título" placeholder="Ex: Leitura do Cap. 4" />,
		);

		const input = screen.getByPlaceholderText("Ex: Leitura do Cap. 4");

		expect(input).toHaveProp("placeholderTextColor", Colors["text-muted"]);
	});

	it("reports what the user types", async () => {
		const onChangeText = jest.fn();
		await render(
			<TextField label="Turma" value="" onChangeText={onChangeText} />,
		);

		await fireEvent.changeText(screen.getByLabelText("Turma"), "3º Médio B");

		expect(onChangeText).toHaveBeenCalledWith("3º Médio B");
	});

	it("forwards the text input props it does not own", async () => {
		await render(
			<TextField
				label="Digite seu e-mail"
				value="ana@escola.br"
				keyboardType="email-address"
				autoCapitalize="none"
				maxLength={120}
			/>,
		);

		const input = screen.getByDisplayValue("ana@escola.br");

		expect(input).toHaveProp("keyboardType", "email-address");
		expect(input).toHaveProp("autoCapitalize", "none");
		expect(input).toHaveProp("maxLength", 120);
	});

	it("shows the error below the field and reads it with the input", async () => {
		await render(<TextField label="Turma" error="Informe a turma" />);

		expect(
			screen.getByRole("alert", { name: "Informe a turma" }),
		).toBeOnTheScreen();
		expect(screen.getByLabelText("Turma")).toHaveProp(
			"accessibilityHint",
			"Informe a turma",
		);
	});

	it("has no error and no hint when the field is valid", async () => {
		await render(<TextField label="Turma" />);

		expect(screen.queryByRole("alert")).not.toBeOnTheScreen();
		expect(
			screen.getByLabelText("Turma").props.accessibilityHint,
		).toBeUndefined();
	});

	it("is editable and enabled by default", async () => {
		await render(<TextField label="Turma" />);

		const input = screen.getByLabelText("Turma");

		expect(input).toBeEnabled();
		expect(input).toHaveProp("editable", true);
	});

	it("exposes the disabled state when it is not editable", async () => {
		await render(<TextField label="Turma" editable={false} />);

		const input = screen.getByLabelText("Turma");

		expect(input).toBeDisabled();
		expect(input).toHaveProp("editable", false);
	});

	it("renders the trailing control inside the box, after the input", async () => {
		await render(<TextField label="Senha" trailing={<Text>olho</Text>} />);

		const box = screen.getByLabelText("Senha").parent;

		expect(screen.getByText("olho").parent).toBe(box);
	});

	it("hands the text input to the given ref", async () => {
		const inputRef = createRef<TextInputInstance>();

		await render(<TextField ref={inputRef} label="Turma" />);

		expect(inputRef.current).not.toBeNull();
		expect(typeof inputRef.current?.focus).toBe("function");
	});

	describe("with react-hook-form", () => {
		it("submits the typed value", async () => {
			const onValidSubmit = jest.fn();
			await render(<LessonFormExample onValidSubmit={onValidSubmit} />);

			await fireEvent.changeText(
				screen.getByLabelText("Nome da disciplina, obrigatório"),
				"Sociologia",
			);
			await fireEvent.press(screen.getByRole("button", { name: "Criar aula" }));

			expect(onValidSubmit).toHaveBeenCalledTimes(1);
			expect(onValidSubmit.mock.calls[0][0]).toEqual({ subject: "Sociologia" });
		});

		it("shows the validation message on the field and does not submit", async () => {
			const onValidSubmit = jest.fn();
			await render(<LessonFormExample onValidSubmit={onValidSubmit} />);

			await fireEvent.press(screen.getByRole("button", { name: "Criar aula" }));

			expect(
				await screen.findByRole("alert", { name: REQUIRED_SUBJECT_MESSAGE }),
			).toBeOnTheScreen();
			expect(onValidSubmit).not.toHaveBeenCalled();
		});

		it("shows on the field an error set from an API response, keeping what was typed", async () => {
			await render(<LessonFormExample onValidSubmit={jest.fn()} />);
			await fireEvent.changeText(
				screen.getByLabelText("Nome da disciplina, obrigatório"),
				"Sociologia",
			);

			await fireEvent.press(
				screen.getByRole("button", { name: "Simular erro da API" }),
			);

			expect(
				await screen.findByRole("alert", { name: API_SUBJECT_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.getByDisplayValue("Sociologia")).toBeOnTheScreen();
		});

		it("lets the form focus the field through the ref", async () => {
			const mountedInputs: TextInputInstance[] = [];
			await render(
				<LessonFormExample
					onValidSubmit={jest.fn()}
					onInputMount={(input) => {
						if (input) {
							mountedInputs.push(input);
						}
					}}
				/>,
			);
			const focus = jest.spyOn(mountedInputs[0], "focus");

			await fireEvent.press(
				screen.getByRole("button", { name: "Focar disciplina" }),
			);

			expect(focus).toHaveBeenCalled();
		});
	});
});
