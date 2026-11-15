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
import type { Activity } from "@/api/schedule";
import { toUtcIso } from "@/lib/dates";
import { lessonOptions } from "@/lib/lesson-options";
import { PARENTS_MEETING, READING } from "@/test-support/activity-fixtures";
import { deferred } from "@/test-support/fake-api";
import { HISTORY, PHILOSOPHY } from "@/test-support/lesson-fixtures";
import { pickInNativePicker } from "@/test-support/native-picker";

import { ActivityForm, type ActivityFormValues } from "./activity-form";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const TITLE_LABEL = "Título da atividade";
const LESSON_LABEL = "Vincular a uma aula";
const DATE_LABEL = "Data da atividade";
const TIME_LABEL = "Horário da atividade";
const DESCRIPTION_LABEL = "Descrição";
const REMINDER_LEAD_LABEL = "Lembrar";
const REMINDER_OFF_TEXT = "Lembrete desativado";
const SUBMIT_LABEL = "Salvar";
const WITH_LESSON = "Com aula";
const STANDALONE = "Avulsa";
const NETWORK_MESSAGE =
	"Sem conexão com a internet. Verifique sua rede e tente novamente.";

const LESSON_OPTIONS = lessonOptions([PHILOSOPHY, HISTORY]);
const [PHILOSOPHY_OPTION, HISTORY_OPTION] = LESSON_OPTIONS;

// O seletor devolve a data com a hora do momento, e a hora com o dia do momento: o formulário
// precisa juntar só o dia de uma com a hora da outra.
const ACTIVITY_DAY = new Date(2026, 8, 24, 15, 45);
const TEN_O_CLOCK = new Date(2026, 9, 13, 10, 0, 41);

type FormProps = Partial<Parameters<typeof ActivityForm>[0]>;
type SubmitHandler = (values: ActivityFormValues) => Promise<void>;

async function renderForm(props: FormProps = {}) {
	const onSubmit = jest.fn<Promise<void>, [ActivityFormValues]>(async () => {});

	await render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<ActivityForm
				lessonOptions={LESSON_OPTIONS}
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

function lessonField() {
	return screen.getByRole("combobox", { name: `${LESSON_LABEL}, opcional` });
}

function reminderLeadField() {
	return screen.getByRole("combobox", { name: REMINDER_LEAD_LABEL });
}

async function chooseReminderLead(label: string) {
	await fireEvent.press(reminderLeadField());
	await fireEvent.press(await screen.findByRole("radio", { name: label }));
}

function typeOption(name: string) {
	return screen.getByRole("radio", { name });
}

function submitButton() {
	return screen.getByRole("button", { name: SUBMIT_LABEL });
}

async function pick(label: string, localDate: Date) {
	await fireEvent.press(pickerField(label));
	await pickInNativePicker(localDate);
}

async function chooseLessonInField(label: string) {
	await fireEvent.press(lessonField());
	await fireEvent.press(await screen.findByRole("radio", { name: label }));
}

async function fillRequiredFields() {
	await fireEvent.changeText(
		screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
		"Correção de provas",
	);
	await pick(DATE_LABEL, ACTIVITY_DAY);
	await pick(TIME_LABEL, TEN_O_CLOCK);
	await fireEvent.changeText(
		screen.getByLabelText(`${DESCRIPTION_LABEL}, obrigatório`),
		"Corrigir as provas do bimestre.",
	);
}

async function submit() {
	await fireEvent.press(submitButton());
}

function validationError(details: Record<string, string[]>) {
	return new ApiError({
		code: "VALIDATION",
		request: "POST /schedule/activities/",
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

describe("ActivityForm", () => {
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
			expect(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
			).toHaveDisplayValue("Correção de provas");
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

	describe("fields", () => {
		it("opens empty, with the fields of the design and the Salvar button", async () => {
			await renderForm();

			expect(screen.getByText("Título da atividade *")).toBeOnTheScreen();
			expect(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
			).toHaveDisplayValue("");
			expect(
				screen.getByText("Vincular a uma aula (opcional)"),
			).toBeOnTheScreen();
			expect(lessonField()).toHaveAccessibilityValue({
				text: "Selecione uma aula",
			});
			expect(screen.getByText("Tipo de atividade")).toBeOnTheScreen();
			expect(typeOption(WITH_LESSON)).toBeOnTheScreen();
			expect(typeOption(STANDALONE)).toBeOnTheScreen();
			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "dd/mm/aaaa",
			});
			expect(pickerField(TIME_LABEL)).toHaveAccessibilityValue({
				text: "--:--",
			});
			expect(submitButton()).toBeEnabled();
		});

		it("names the second group Data e horário, without a label on each field", async () => {
			await renderForm();

			expect(screen.getByText("Data e horário")).toBeOnTheScreen();
			expect(screen.queryByText(DATE_LABEL)).toBeNull();
			expect(screen.queryByText(TIME_LABEL)).toBeNull();
		});

		it("marks the description as required, with the asterisk", async () => {
			await renderForm();

			expect(screen.getByText("Descrição *")).toBeOnTheScreen();
			expect(screen.queryByText("Descrição (opcional)")).toBeNull();
		});

		it("offers the given lessons in the field", async () => {
			await renderForm();

			await fireEvent.press(lessonField());

			expect(
				screen
					.getAllByRole("radio")
					.map((option) => option.props.accessibilityLabel),
			).toEqual(
				expect.arrayContaining([PHILOSOPHY_OPTION.label, HISTORY_OPTION.label]),
			);
		});

		it("says there is no lesson when the list has no option", async () => {
			await renderForm({ lessonOptions: [] });

			await fireEvent.press(lessonField());

			expect(screen.getByText("Você ainda não tem aulas.")).toBeOnTheScreen();
		});
	});

	describe("activity type", () => {
		it("is Avulsa while no lesson is chosen", async () => {
			await renderForm();

			expect(typeOption(STANDALONE)).toBeChecked();
			expect(typeOption(WITH_LESSON)).not.toBeChecked();
		});

		it("turns to Com aula when a lesson is chosen in the field", async () => {
			await renderForm();

			await chooseLessonInField(HISTORY_OPTION.label);

			expect(lessonField()).toHaveAccessibilityValue({
				text: HISTORY_OPTION.label,
			});
			expect(typeOption(WITH_LESSON)).toBeChecked();
			expect(typeOption(STANDALONE)).not.toBeChecked();
		});

		it("opens the list of lessons from Com aula and links the chosen one", async () => {
			await renderForm();

			await fireEvent.press(typeOption(WITH_LESSON));
			expect(
				await screen.findByRole("header", { name: LESSON_LABEL }),
			).toBeOnTheScreen();
			await fireEvent.press(
				screen.getByRole("radio", { name: PHILOSOPHY_OPTION.label }),
			);

			expect(screen.queryByRole("header", { name: LESSON_LABEL })).toBeNull();
			expect(lessonField()).toHaveAccessibilityValue({
				text: PHILOSOPHY_OPTION.label,
			});
			expect(typeOption(WITH_LESSON)).toBeChecked();
		});

		it("stays Avulsa when the list opened by Com aula is closed without a choice", async () => {
			await renderForm();
			await fireEvent.press(typeOption(WITH_LESSON));
			const listHeader = await screen.findByRole("header", {
				name: LESSON_LABEL,
			});

			let modal = listHeader.parent;
			while (modal && modal.type !== "Modal") {
				modal = modal.parent;
			}
			if (!modal) {
				throw new Error("The list is not inside a modal");
			}
			await fireEvent(modal, "requestClose");

			expect(screen.queryByRole("header", { name: LESSON_LABEL })).toBeNull();
			expect(typeOption(STANDALONE)).toBeChecked();
		});

		it("unlinks the lesson when Avulsa is pressed", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await chooseLessonInField(HISTORY_OPTION.label);

			await fireEvent.press(typeOption(STANDALONE));
			await submit();

			expect(lessonField()).toHaveAccessibilityValue({
				text: "Selecione uma aula",
			});
			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].lessonId).toBeNull();
		});

		it("does nothing when the option already marked is pressed", async () => {
			await renderForm({ initialActivity: READING });

			await fireEvent.press(typeOption(WITH_LESSON));

			expect(screen.queryByRole("header", { name: LESSON_LABEL })).toBeNull();
			expect(typeOption(WITH_LESSON)).toBeChecked();
		});
	});

	describe("telling the screen what was chosen", () => {
		it("reports the picked day, which the lesson options follow", async () => {
			const onDateChange = jest.fn();
			await renderForm({ onDateChange });

			await pick(DATE_LABEL, ACTIVITY_DAY);

			expect(onDateChange).toHaveBeenCalledTimes(1);
			expect(onDateChange.mock.calls[0][0].toDateString()).toBe(
				ACTIVITY_DAY.toDateString(),
			);
		});

		it("reports every change of the linked lesson, from the field, from Com aula and from Avulsa", async () => {
			const onLessonChange = jest.fn();
			await renderForm({ onLessonChange });

			await chooseLessonInField(HISTORY_OPTION.label);
			await fireEvent.press(typeOption(STANDALONE));
			await fireEvent.press(typeOption(WITH_LESSON));
			await fireEvent.press(
				await screen.findByRole("radio", { name: PHILOSOPHY_OPTION.label }),
			);

			expect(onLessonChange.mock.calls).toEqual([
				[HISTORY.id],
				[null],
				[PHILOSOPHY.id],
			]);
		});
	});

	describe("validation", () => {
		it("asks for every required field, in Portuguese, without sending", async () => {
			const { onSubmit } = await renderForm();

			await submit();

			expect(
				await screen.findByText("Informe o título da atividade"),
			).toBeOnTheScreen();
			expect(screen.getByText("Informe a data da atividade")).toBeOnTheScreen();
			expect(
				screen.getByText("Informe o horário da atividade"),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Informe a descrição da atividade"),
			).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not accept a title or a description made only of spaces", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await fireEvent.changeText(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
				"   ",
			);
			await fireEvent.changeText(
				screen.getByLabelText(`${DESCRIPTION_LABEL}, obrigatório`),
				" ",
			);

			await submit();

			expect(
				await screen.findByText("Informe o título da atividade"),
			).toBeOnTheScreen();
			expect(
				screen.getByText("Informe a descrição da atividade"),
			).toBeOnTheScreen();
			expect(onSubmit).not.toHaveBeenCalled();
		});

		it("does not require a lesson", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].lessonId).toBeNull();
		});
	});

	describe("submit", () => {
		it("delivers the activity with day and time joined, in UTC, and without surrounding spaces", async () => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await fireEvent.changeText(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
				"  Correção de provas ",
			);
			await chooseLessonInField(HISTORY_OPTION.label);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit).toHaveBeenCalledWith({
				title: "Correção de provas",
				description: "Corrigir as provas do bimestre.",
				startsAt: toUtcIso(new Date(2026, 8, 24, 10, 0)),
				lessonId: HISTORY.id,
				reminderLeadMinutes: 30,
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
		});
	});

	describe("starting on a given day", () => {
		const CHOSEN_DAY = new Date(2026, 10, 18);

		it("opens with the day already chosen and the rest empty", async () => {
			await renderForm({ initialDate: CHOSEN_DAY });

			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "18/11/2026",
			});
			expect(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
			).toHaveDisplayValue("");
			expect(typeOption(STANDALONE)).toBeChecked();
		});

		it("sends the activity on that day without asking for the date again", async () => {
			const { onSubmit } = await renderForm({ initialDate: CHOSEN_DAY });
			await fireEvent.changeText(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
				"Correção de provas",
			);
			await pick(TIME_LABEL, TEN_O_CLOCK);
			await fireEvent.changeText(
				screen.getByLabelText(`${DESCRIPTION_LABEL}, obrigatório`),
				"Corrigir as provas do bimestre.",
			);

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0]).toMatchObject({
				startsAt: toUtcIso(new Date(2026, 10, 18, 10, 0)),
			});
		});

		it("prefers the activity being edited over the given day", async () => {
			await renderForm({ initialActivity: READING, initialDate: CHOSEN_DAY });

			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
		});
	});

	describe("editing", () => {
		it("opens filled with the activity, in local time", async () => {
			await renderForm({ initialActivity: READING });

			expect(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
			).toHaveDisplayValue(READING.title);
			expect(lessonField()).toHaveAccessibilityValue({
				text: HISTORY_OPTION.label,
			});
			expect(typeOption(WITH_LESSON)).toBeChecked();
			expect(pickerField(DATE_LABEL)).toHaveAccessibilityValue({
				text: "14/09/2026",
			});
			expect(pickerField(TIME_LABEL)).toHaveAccessibilityValue({
				text: "10:00",
			});
			expect(
				screen.getByLabelText(`${DESCRIPTION_LABEL}, obrigatório`),
			).toHaveDisplayValue(READING.description);
		});

		it("opens a standalone activity as Avulsa", async () => {
			await renderForm({ initialActivity: PARENTS_MEETING });

			expect(typeOption(STANDALONE)).toBeChecked();
			expect(lessonField()).toHaveAccessibilityValue({
				text: "Selecione uma aula",
			});
		});

		it("delivers the same values when nothing is changed", async () => {
			const { onSubmit } = await renderForm({ initialActivity: READING });

			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit).toHaveBeenCalledWith({
				title: READING.title,
				description: READING.description,
				startsAt: READING.starts_at,
				lessonId: READING.lesson,
				reminderLeadMinutes: READING.reminder_lead_minutes,
			});
		});
	});

	describe("reminder lead", () => {
		const READING_A_DAY_BEFORE: Activity = {
			...READING,
			reminder_lead_minutes: 1440,
		};
		const READING_WITHOUT_REMINDER: Activity = {
			...READING_A_DAY_BEFORE,
			reminder_enabled: false,
		};

		it("sits below the date and time and above the description", async () => {
			await renderForm();

			// A busca devolve os rótulos na ordem em que aparecem na tela.
			expect(
				screen.getAllByText(/^(Data e horário|Lembrar|Descrição \*)$/),
			).toEqual([
				screen.getByText("Data e horário"),
				screen.getByText(REMINDER_LEAD_LABEL),
				screen.getByText(`${DESCRIPTION_LABEL} *`),
			]);
		});

		it("starts at 30 minutos antes on a new activity, enabled and without helper text", async () => {
			await renderForm();

			expect(reminderLeadField()).toHaveAccessibilityValue({
				text: "30 minutos antes",
			});
			expect(reminderLeadField()).toBeEnabled();
			expect(screen.queryByText(REMINDER_OFF_TEXT)).toBeNull();
		});

		it("offers the five leads of the API, in order", async () => {
			await renderForm();

			await fireEvent.press(reminderLeadField());

			expect(
				screen
					.getAllByRole("radio", { name: /antes$/ })
					.map((option) => option.props.accessibilityLabel),
			).toEqual([
				"30 minutos antes",
				"1 hora antes",
				"1 dia antes",
				"3 dias antes",
				"7 dias antes",
			]);
			expect(
				screen.getByRole("radio", { name: "30 minutos antes" }),
			).toBeChecked();
		});

		it.each([
			["30 minutos antes", 30],
			["1 hora antes", 60],
			["1 dia antes", 1440],
			["3 dias antes", 4320],
			["7 dias antes", 10080],
		] as const)("delivers %s as %i minutes", async (label, leadMinutes) => {
			const { onSubmit } = await renderForm();
			await fillRequiredFields();
			await chooseReminderLead(label);

			expect(reminderLeadField()).toHaveAccessibilityValue({ text: label });
			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].reminderLeadMinutes).toBe(leadMinutes);
		});

		it("opens the edition with the lead of the activity, and delivers the new choice", async () => {
			const { onSubmit } = await renderForm({
				initialActivity: READING_A_DAY_BEFORE,
			});

			expect(reminderLeadField()).toHaveAccessibilityValue({
				text: "1 dia antes",
			});
			expect(reminderLeadField()).toBeEnabled();
			await chooseReminderLead("7 dias antes");
			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].reminderLeadMinutes).toBe(10080);
		});

		it("is disabled with the saved lead and says why when the reminder is off", async () => {
			const { onSubmit } = await renderForm({
				initialActivity: READING_WITHOUT_REMINDER,
			});
			const field = screen.getByRole("combobox", {
				name: REMINDER_LEAD_LABEL,
				disabled: true,
			});

			expect(field).toHaveAccessibilityValue({ text: "1 dia antes" });
			expect(field).toHaveProp("accessibilityHint", REMINDER_OFF_TEXT);
			expect(screen.getByText(REMINDER_OFF_TEXT)).toBeOnTheScreen();
			await fireEvent.press(field);
			expect(screen.queryAllByRole("radio", { name: /antes$/ })).toHaveLength(
				0,
			);
			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
			expect(onSubmit.mock.calls[0][0].reminderLeadMinutes).toBe(1440);
		});

		it("puts the VALIDATION detail of the lead on its field", async () => {
			const onSubmit = rejectingWith(
				validationError({
					reminder_lead_minutes: ["Escolha uma antecedência válida."],
				}),
			);
			await renderForm({ onSubmit });
			await fillRequiredFields();

			await submit();

			expect(
				await screen.findByText("Escolha uma antecedência válida."),
			).toBeOnTheScreen();
			expect(reminderLeadField()).toHaveProp(
				"accessibilityHint",
				"Escolha uma antecedência válida.",
			);
			expect(screen.queryByText("Dados inválidos.")).toBeNull();
		});
	});

	describe("API errors", () => {
		it("puts the VALIDATION details on their fields and keeps what was typed", async () => {
			const onSubmit = rejectingWith(
				validationError({
					title: ["Já existe uma atividade com este título."],
					description: ["Descreva a atividade."],
					starts_at: ["Escolha um horário futuro."],
					lesson_id: ["Aula não encontrada."],
				}),
			);
			await renderForm({ onSubmit });
			await fillRequiredFields();

			await submit();

			expect(
				await screen.findByText("Já existe uma atividade com este título."),
			).toBeOnTheScreen();
			expect(screen.getByText("Descreva a atividade.")).toBeOnTheScreen();
			expect(pickerField(DATE_LABEL)).toHaveProp(
				"accessibilityHint",
				"Escolha um horário futuro.",
			);
			expect(lessonField()).toHaveProp(
				"accessibilityHint",
				"Aula não encontrada.",
			);
			expect(screen.queryByText("Dados inválidos.")).toBeNull();
			expect(
				screen.getByLabelText(`${TITLE_LABEL}, obrigatório`),
			).toHaveDisplayValue("Correção de provas");
		});

		it("sends a detail without a matching field to the form alert", async () => {
			const onSubmit = rejectingWith(
				validationError({ non_field_errors: ["Limite de atividades do dia."] }),
			);
			await renderForm({ onSubmit });
			await fillRequiredFields();

			await submit();

			expect(
				await screen.findByRole("alert", {
					name: "Limite de atividades do dia.",
				}),
			).toBeOnTheScreen();
		});

		it("says there is no connection and clears the alert on the next try", async () => {
			const onSubmit = jest
				.fn<Promise<void>, [ActivityFormValues]>()
				.mockRejectedValueOnce(
					new ApiError({
						code: "NETWORK_UNAVAILABLE",
						request: "POST /schedule/activities/",
					}),
				)
				.mockResolvedValueOnce(undefined);
			await renderForm({ onSubmit });
			await fillRequiredFields();

			await submit();
			expect(
				await screen.findByRole("alert", { name: NETWORK_MESSAGE }),
			).toBeOnTheScreen();
			await submit();

			await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
			expect(screen.queryByRole("alert", { name: NETWORK_MESSAGE })).toBeNull();
		});
	});
});
