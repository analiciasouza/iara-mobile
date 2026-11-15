import { onlineManager } from "@tanstack/react-query";
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ApiError } from "@/api/client";
import { toUtcIso } from "@/lib/dates";
import { lessonPlanOptions } from "@/lib/lesson-plan-options";
import { deferred } from "@/test-support/fake-api";
import { HISTORY, PHILOSOPHY } from "@/test-support/lesson-fixtures";
import { COLD_WAR, ETHICS } from "@/test-support/lesson-plan-fixtures";
import { pickInNativePicker } from "@/test-support/native-picker";

import { LessonForm, type LessonFormValues } from "./lesson-form";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const SUBJECT_LABEL = "Nome da disciplina";
const CLASS_LABEL = "Turma";
const DATE_LABEL = "Data da aula";
const START_LABEL = "Hora de Início";
const END_LABEL = "Hora de Término";
const PLAN_LABEL = "Plano de aula";
const SUBMIT_LABEL = "Criar aula";
const END_BEFORE_START_MESSAGE =
	"A hora de término deve ser depois da hora de início";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";

const PLAN_OPTIONS = lessonPlanOptions([COLD_WAR, ETHICS]);

// O seletor devolve a data com a hora do momento, e a hora com o dia do momento: o formulário
// precisa juntar só o dia de uma com a hora da outra.
const LESSON_DAY = new Date(2026, 2, 20, 15, 45);
const HALF_PAST_SEVEN = new Date(2026, 9, 13, 7, 30, 41);
const TEN_PAST_NINE = new Date(2026, 9, 13, 9, 10, 5);

type FormProps = Partial<Parameters<typeof LessonForm>[0]>;
type SubmitHandler = (values: LessonFormValues) => Promise<void>;

async function renderForm(props: FormProps = {}) {
	const onSubmit = jest.fn<Promise<void>, [LessonFormValues]>(async () => {});

	await render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<LessonForm
				planOptions={PLAN_OPTIONS}
				submitLabel={SUBMIT_LABEL}
				onSubmit={onSubmit}
				{...props}
			/>
		</SafeAreaProvider>,
	);

	return { onSubmit };
}

function pickerField(label: string) {
	return screen.getByRole("button", {
		name: label,
		includeHiddenElements: true,
	});
}

function submitButton() {
	return screen.getByRole("button", { name: SUBMIT_LABEL });
}

async function pick(label: string, localDate: Date) {
	await fireEvent.press(pickerField(label));
	await pickInNativePicker(localDate);
}

async function choosePlan(title: string) {
	await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));
	await fireEvent.press(await screen.findByRole("radio", { name: title }));
}

async function fillRequiredFields({
	startTime = HALF_PAST_SEVEN,
	endTime = TEN_PAST_NINE,
} = {}) {
	await fireEvent.changeText(
		screen.getByLabelText(SUBJECT_LABEL),
		"Sociologia",
	);
	await fireEvent.changeText(screen.getByLabelText(CLASS_LABEL), "3º Médio B");
	await pick(DATE_LABEL, LESSON_DAY);
	await pick(START_LABEL, startTime);
	await pick(END_LABEL, endTime);
}

async function submit() {
	await fireEvent.press(submitButton());
}

function validationError(details: Record<string, string[]>) {
	return new ApiError({
		code: "VALIDATION",
		request: "POST /schedule/lessons/",
		status: 400,
		userMessage: "Dados inválidos.",
		details,
	});
}

function rejectingWith(error: unknown): SubmitHandler {
	return jest.fn(async () => {
		throw error;
	});
}

describe("LessonForm", () => {
	describe("without connection", () => {
		afterEach(async () => {
			await act(async () => onlineManager.setOnline(true));
		});

		it("disables the submit button and sends nothing, keeping the fields editable and what was typed", async () => {
			onlineManager.setOnline(false);
			const { onSubmit } = await renderForm();

			await fillRequiredFields();
			await submit();

			expect(submitButton()).toBeDisabled();
			expect(onSubmit).not.toHaveBeenCalled();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Sociologia",
			);
		});

		it("enables the submit button again when the connection is back", async () => {
			onlineManager.setOnline(false);
			const { onSubmit } = await renderForm();
			await fillRequiredFields();

			await act(async () => onlineManager.setOnline(true));
			await submit();

			expect(submitButton()).toBeEnabled();
			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
		});
	});

	describe("blocks", () => {
		it("shows the two blocks of the design, the first marked as required", async () => {
			await renderForm();

			expect(
				screen.getByRole("header", {
					name: "Informações Básicas, obrigatório",
				}),
			).toHaveTextContent("Informações Básicas *");
			expect(
				screen.getByRole("header", { name: "Vincular Plano de aula" }),
			).toBeOnTheScreen();
		});

		it("opens empty, with the fields of the design and the given button", async () => {
			await renderForm();

			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue("");
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue("");
			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "dd/mm/aaaa",
			});
			expect(pickerField(START_LABEL)).toHaveAccessibilityValue({
				text: "--:--",
			});
			expect(pickerField(END_LABEL)).toHaveAccessibilityValue({
				text: "--:--",
			});
			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: "Selecionar" });
			expect(submitButton()).toBeEnabled();
		});

		it("offers the given plans in the list", async () => {
			await renderForm();

			await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));

			expect(
				screen
					.getAllByRole("radio")
					.map((plan) => plan.props.accessibilityLabel),
			).toEqual([COLD_WAR.title, ETHICS.title]);
		});

		it("says there is no plan when the list has no option", async () => {
			await renderForm({ planOptions: [] });

			await fireEvent.press(screen.getByRole("combobox", { name: PLAN_LABEL }));

			expect(
				screen.getByText("Você ainda não tem planos de aula."),
			).toBeOnTheScreen();
		});
	});

	describe("validation", () => {
		it("asks for every required field, in Portuguese, without sending", async () => {
			const { onSubmit } = await renderForm();

			await submit();

			expect(
				await screen.findByText("Informe o nome da disciplina"),
			).toBeOnTheScreen();
			expect(screen.getByText("Informe a turma")).toBeOnTheScreen();
			expect(screen.getByText("Informe a data da aula")).toBeOnTheScreen();
			expect(screen.getByText("Informe a hora de início")).toBeOnTheScreen();
			expect(screen.getByText("Informe a hora de término")).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not accept a subject or a class made only of spaces", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await fireEvent.changeText(screen.getByLabelText(SUBJECT_LABEL), "   ");
			await fireEvent.changeText(screen.getByLabelText(CLASS_LABEL), " ");

			await submit();

			expect(
				await screen.findByText("Informe o nome da disciplina"),
			).toBeOnTheScreen();
			expect(screen.getByText("Informe a turma")).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not require a lesson plan", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].lessonPlanId).toBeNull();
		});

		it("refuses an end time before the start time, on the end field", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields({
				startTime: TEN_PAST_NINE,
				endTime: HALF_PAST_SEVEN,
			});

			await submit();

			expect(
				await screen.findByText(END_BEFORE_START_MESSAGE),
			).toBeOnTheScreen();
			expect(pickerField(END_LABEL)).toHaveProp(
				"accessibilityHint",
				END_BEFORE_START_MESSAGE,
			);
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("refuses an end time equal to the start time, whatever the seconds", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields({
				startTime: HALF_PAST_SEVEN,
				endTime: new Date(2026, 5, 1, 7, 30, 59),
			});

			await submit();

			expect(
				await screen.findByText(END_BEFORE_START_MESSAGE),
			).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("accepts the lesson once the end time is fixed", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields({
				startTime: TEN_PAST_NINE,
				endTime: HALF_PAST_SEVEN,
			});
			await submit();
			await screen.findByText(END_BEFORE_START_MESSAGE);

			await pick(END_LABEL, new Date(2026, 9, 13, 10, 0));
			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(screen.queryByText(END_BEFORE_START_MESSAGE)).toBeNull();
		});
	});

	describe("submit", () => {
		it("delivers the lesson with day and times joined, in UTC", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await choosePlan(ETHICS.title);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit).toHaveBeenCalledWith({
				subject: "Sociologia",
				classGroup: "3º Médio B",
				startsAt: toUtcIso(new Date(2026, 2, 20, 7, 30)),
				endsAt: toUtcIso(new Date(2026, 2, 20, 9, 10)),
				lessonPlanId: ETHICS.id,
			});
		});

		it("sends ISO 8601 instants in UTC", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			const [{ startsAt, endsAt }] = onSubmit.mock.calls[0];
			expect(startsAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
			expect(endsAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\.000Z$/);
		});

		it("keeps a late lesson on the chosen local day, even if UTC is already the next day", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields({
				startTime: new Date(2026, 9, 13, 22, 30),
				endTime: new Date(2026, 9, 13, 23, 20),
			});

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				startsAt: toUtcIso(new Date(2026, 2, 20, 22, 30)),
				endsAt: toUtcIso(new Date(2026, 2, 20, 23, 20)),
			});
		});

		it("drops the spaces around subject and class", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"  Filosofia ",
			);
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				" 2º Médio A ",
			);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				subject: "Filosofia",
				classGroup: "2º Médio A",
			});
		});

		it("shows progress on the button and ignores a second press while sending", async () => {
			const gate = deferred<void>();
			const onSubmit = jest.fn(() => gate.promise);
			await renderForm({ onSubmit });
			await fillRequiredFields();

			await submit();

			await waitFor(() => expect(submitButton()).toBeBusy());
			expect(submitButton()).toBeDisabled();
			await submit();
			expect(onSubmit).toHaveBeenCalledTimes(1);

			await act(async () => gate.resolve());

			await waitFor(() => expect(submitButton()).toBeEnabled());
			expect(submitButton()).not.toBeBusy();
		});
	});

	describe("starting on a given day", () => {
		const CHOSEN_DAY = new Date(2026, 10, 18);

		it("opens with the day already chosen and the rest empty", async () => {
			await renderForm({ initialDate: CHOSEN_DAY });

			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "18/11/2026",
			});
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue("");
			expect(pickerField(START_LABEL)).toHaveAccessibilityValue({
				text: "--:--",
			});
		});

		it("sends the lesson on that day without asking for the date again", async () => {
			const { onSubmit } = await renderForm({ initialDate: CHOSEN_DAY });
			await fireEvent.changeText(
				screen.getByLabelText(SUBJECT_LABEL),
				"Sociologia",
			);
			await fireEvent.changeText(
				screen.getByLabelText(CLASS_LABEL),
				"3º Médio B",
			);
			await pick(START_LABEL, HALF_PAST_SEVEN);
			await pick(END_LABEL, TEN_PAST_NINE);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				startsAt: toUtcIso(new Date(2026, 10, 18, 7, 30)),
				endsAt: toUtcIso(new Date(2026, 10, 18, 9, 10)),
			});
		});

		it("lets the day be changed", async () => {
			const { onSubmit } = await renderForm({ initialDate: CHOSEN_DAY });
			await fillRequiredFields();

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				startsAt: toUtcIso(new Date(2026, 2, 20, 7, 30)),
			});
		});

		it("prefers the lesson being edited over the given day", async () => {
			await renderForm({ initialLesson: PHILOSOPHY, initialDate: CHOSEN_DAY });

			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
		});
	});

	describe("editing", () => {
		it("opens filled with the lesson, in local time", async () => {
			await renderForm({ initialLesson: PHILOSOPHY });

			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Filosofia",
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue(
				"3º Médio B",
			);
			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
			expect(pickerField(START_LABEL)).toHaveAccessibilityValue({
				text: "07:30",
			});
			expect(pickerField(END_LABEL)).toHaveAccessibilityValue({
				text: "09:10",
			});
			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: ETHICS.title });
		});

		it("shows the placeholder for a lesson without plan", async () => {
			await renderForm({ initialLesson: HISTORY });

			expect(
				screen.getByRole("combobox", { name: PLAN_LABEL }),
			).toHaveAccessibilityValue({ text: "Selecionar" });
		});

		it("opens the class empty for an older lesson that kept the class in the room field", async () => {
			const { onSubmit } = await renderForm({
				initialLesson: { ...HISTORY, class_group: "", location: "2º Médio A" },
			});

			expect(screen.getByLabelText(CLASS_LABEL)).toHaveDisplayValue("");

			await submit();

			expect(await screen.findByText("Informe a turma")).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("delivers the same instants when nothing is changed", async () => {
			const { onSubmit } = await renderForm({ initialLesson: PHILOSOPHY });

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit).toHaveBeenCalledWith({
				subject: PHILOSOPHY.subject,
				classGroup: PHILOSOPHY.class_group,
				startsAt: PHILOSOPHY.starts_at,
				endsAt: PHILOSOPHY.ends_at,
				lessonPlanId: PHILOSOPHY.lesson_plan,
			});
		});

		it("moves both times to the new day when only the date changes", async () => {
			const { onSubmit } = await renderForm({ initialLesson: PHILOSOPHY });
			await pick(DATE_LABEL, new Date(2026, 8, 21, 18, 0));

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				startsAt: toUtcIso(new Date(2026, 8, 21, 7, 30)),
				endsAt: toUtcIso(new Date(2026, 8, 21, 9, 10)),
			});
		});

		it("keeps the plan of the lesson when it is not among the options", async () => {
			const { onSubmit } = await renderForm({
				initialLesson: PHILOSOPHY,
				planOptions: lessonPlanOptions([COLD_WAR]),
			});

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].lessonPlanId).toBe(ETHICS.id);
		});

		it("delivers the newly chosen plan", async () => {
			const { onSubmit } = await renderForm({ initialLesson: PHILOSOPHY });
			await choosePlan(COLD_WAR.title);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].lessonPlanId).toBe(COLD_WAR.id);
		});
	});

	describe("API errors", () => {
		it("puts each VALIDATION detail on its field", async () => {
			await renderForm({
				initialLesson: PHILOSOPHY,
				onSubmit: rejectingWith(
					validationError({
						subject: ["Disciplina inválida."],
						class_group: ["Turma inválida."],
						starts_at: ["Já existe uma aula neste horário."],
						ends_at: ["O término deve ser depois do início."],
						lesson_plan_id: ["Plano de aula não encontrado."],
					}),
				),
			});

			await submit();

			expect(await screen.findByText("Disciplina inválida.")).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveProp(
				"accessibilityHint",
				"Disciplina inválida.",
			);
			expect(screen.getByLabelText(CLASS_LABEL)).toHaveProp(
				"accessibilityHint",
				"Turma inválida.",
			);
			expect(pickerField(START_LABEL)).toHaveProp(
				"accessibilityHint",
				"Já existe uma aula neste horário.",
			);
			expect(pickerField(END_LABEL)).toHaveProp(
				"accessibilityHint",
				"O término deve ser depois do início.",
			);
			expect(screen.getByRole("combobox", { name: PLAN_LABEL })).toHaveProp(
				"accessibilityHint",
				"Plano de aula não encontrado.",
			);
			expect(screen.queryByText("Dados inválidos.")).toBeNull();
		});

		it("shows in the form alert what the backend says about a field the form does not have", async () => {
			await renderForm({
				initialLesson: PHILOSOPHY,
				onSubmit: rejectingWith(
					validationError({ title: ["Informe o título da aula."] }),
				),
			});

			await submit();

			expect(
				await screen.findByRole("alert", { name: "Informe o título da aula." }),
			).toBeOnTheScreen();
		});

		it("shows the message of the backend for a VALIDATION without details", async () => {
			await renderForm({
				initialLesson: PHILOSOPHY,
				onSubmit: rejectingWith(validationError({})),
			});

			await submit();

			expect(
				await screen.findByRole("alert", { name: "Dados inválidos." }),
			).toBeOnTheScreen();
		});

		it("says there is no connection and keeps what was typed", async () => {
			await renderForm({
				onSubmit: rejectingWith(
					new ApiError({
						code: "NETWORK_UNAVAILABLE",
						request: "POST /schedule/lessons/",
					}),
				),
			});
			await fillRequiredFields();

			await submit();

			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			expect(screen.getByLabelText(SUBJECT_LABEL)).toHaveDisplayValue(
				"Sociologia",
			);
			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "20/03/2026",
			});
			expect(submitButton()).toBeEnabled();
		});

		it("never shows the technical text of an unknown failure", async () => {
			await renderForm({
				initialLesson: PHILOSOPHY,
				onSubmit: rejectingWith(new TypeError("undefined is not a function")),
			});

			await submit();

			expect(
				await screen.findByRole("alert", {
					name: "Algo deu errado. Tente novamente em instantes.",
				}),
			).toBeOnTheScreen();
			expect(screen.queryByText(/undefined is not a function/)).toBeNull();
		});

		it("clears the alert when the lesson is sent again", async () => {
			const onSubmit = jest
				.fn<Promise<void>, [LessonFormValues]>()
				.mockRejectedValueOnce(
					new ApiError({
						code: "NETWORK_UNAVAILABLE",
						request: "POST /schedule/lessons/",
					}),
				)
				.mockResolvedValueOnce();
			await renderForm({ initialLesson: PHILOSOPHY, onSubmit });
			await submit();
			await screen.findByRole("alert", { name: NETWORK_MESSAGE });

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
			await waitFor(() =>
				expect(
					screen.queryByRole("alert", { name: NETWORK_MESSAGE }),
				).toBeNull(),
			);
		});
	});
});
