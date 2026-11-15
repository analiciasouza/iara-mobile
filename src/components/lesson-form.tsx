import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import { z } from "zod";

import type { Lesson } from "@/api/schedule";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { TimeField } from "@/components/ui/time-field";
import { useCanWrite } from "@/hooks/use-can-write";
import { toLocal, toUtcIso, withLocalTime } from "@/lib/dates";
import { formApiErrors } from "@/lib/form-api-errors";
import { requiredDate } from "@/lib/form-schemas";

import { FormSection } from "./form-section";

/** O que o formulário entrega, já com os horários em UTC ISO 8601. */
export type LessonFormValues = {
	subject: string;
	// Campo "Turma" do design (`class_group`). O design não tem campo de sala (`location`).
	classGroup: string;
	startsAt: string;
	endsAt: string;
	lessonPlanId: string | null;
};

type LessonFormProps = {
	// Aula que preenche o formulário na edição; sem ela, o formulário abre vazio.
	initialLesson?: Lesson;
	// Dia, em relógio local, que já vem escolhido no formulário vazio, como o dia aberto na Agenda.
	initialDate?: Date | null;
	planOptions: readonly SelectOption<string>[];
	submitLabel: string;
	// Rejeitar com o erro da API marca os campos e mostra o alerta; o formulário não é limpo.
	onSubmit: (values: LessonFormValues) => Promise<void>;
};

const NO_PLANS_MESSAGE = "Você ainda não tem planos de aula.";
const END_BEFORE_START_MESSAGE =
	"A hora de término deve ser depois da hora de início";

// O `zod` só confere preenchimento e formato, para dar retorno rápido: a regra é do backend.
const lessonSchema = z
	.object({
		subject: z.string().trim().min(1, "Informe o nome da disciplina"),
		classGroup: z.string().trim().min(1, "Informe a turma"),
		date: requiredDate("Informe a data da aula"),
		startTime: requiredDate("Informe a hora de início"),
		endTime: requiredDate("Informe a hora de término"),
		lessonPlanId: z.string().nullable(),
	})
	.refine(
		({ date, startTime, endTime }) =>
			withLocalTime(date, endTime) > withLocalTime(date, startTime),
		{ path: ["endTime"], error: END_BEFORE_START_MESSAGE },
	);

type LessonFormInput = z.input<typeof lessonSchema>;
type LessonFormOutput = z.output<typeof lessonSchema>;
type LessonFormField = keyof LessonFormInput;

// O backend aponta o erro pelo nome do campo dele; a data não tem campo próprio na API.
const FORM_FIELD_BY_API_FIELD = {
	subject: "subject",
	class_group: "classGroup",
	starts_at: "startTime",
	ends_at: "endTime",
	lesson_plan_id: "lessonPlanId",
} as const satisfies Record<string, LessonFormField>;

type ApiField = keyof typeof FORM_FIELD_BY_API_FIELD;

const API_FIELDS = Object.keys(FORM_FIELD_BY_API_FIELD) as ApiField[];

const EMPTY_FORM: LessonFormInput = {
	subject: "",
	classGroup: "",
	date: null,
	startTime: null,
	endTime: null,
	lessonPlanId: null,
};

function formOf(lesson: Lesson): LessonFormInput {
	const localStart = toLocal(lesson.starts_at);

	return {
		subject: lesson.subject,
		classGroup: lesson.class_group,
		date: localStart,
		startTime: localStart,
		endTime: toLocal(lesson.ends_at),
		lessonPlanId: lesson.lesson_plan,
	};
}

function valuesOf({
	subject,
	classGroup,
	date,
	startTime,
	endTime,
	lessonPlanId,
}: LessonFormOutput): LessonFormValues {
	return {
		subject,
		classGroup,
		startsAt: toUtcIso(withLocalTime(date, startTime)),
		endsAt: toUtcIso(withLocalTime(date, endTime)),
		lessonPlanId,
	};
}

/** Formulário de "Nova aula" e de "Editar Aula": os mesmos blocos, com o botão de cada tela. */
export function LessonForm({
	initialLesson,
	initialDate = null,
	planOptions,
	submitLabel,
	onSubmit,
}: LessonFormProps) {
	// Sem rede o envio fica desabilitado, e os campos continuam editáveis com o que foi digitado.
	const canWrite = useCanWrite();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError, formState } = useForm<
		LessonFormInput,
		unknown,
		LessonFormOutput
	>({
		resolver: zodResolver(lessonSchema),
		defaultValues: initialLesson
			? formOf(initialLesson)
			: { ...EMPTY_FORM, date: initialDate },
	});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		for (const apiField of API_FIELDS) {
			const message = fieldErrors[apiField];
			if (message) {
				setError(FORM_FIELD_BY_API_FIELD[apiField], { message });
			}
		}
		setFormError(formMessage);
	};

	const sendLesson = handleSubmit(async (lesson) => {
		setFormError(null);
		try {
			await onSubmit(valuesOf(lesson));
		} catch (error) {
			showFailure(error);
		}
	});

	// O botão dispara o envio e não espera por ele: o andamento chega por `isSubmitting`, e todo
	// erro é tratado dentro do envio.
	const submit = () => {
		void sendLesson();
	};

	return (
		<View className="gap-four">
			<FormSection title="Informações Básicas" required>
				<Controller
					control={control}
					name="subject"
					render={({ field, fieldState }) => (
						<TextField
							label="Nome da disciplina"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="classGroup"
					render={({ field, fieldState }) => (
						<TextField
							label="Turma"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="date"
					render={({ field, fieldState }) => (
						<DateField
							label="Data da aula"
							value={field.value}
							onChange={field.onChange}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<View className="flex-row gap-three">
					<View className="flex-1">
						<Controller
							control={control}
							name="startTime"
							render={({ field, fieldState }) => (
								<TimeField
									label="Hora de Início"
									value={field.value}
									onChange={field.onChange}
									error={fieldState.error?.message}
								/>
							)}
						/>
					</View>
					<View className="flex-1">
						<Controller
							control={control}
							name="endTime"
							render={({ field, fieldState }) => (
								<TimeField
									label="Hora de Término"
									value={field.value}
									onChange={field.onChange}
									error={fieldState.error?.message}
								/>
							)}
						/>
					</View>
				</View>
			</FormSection>
			<FormSection title="Vincular Plano de aula">
				<Controller
					control={control}
					name="lessonPlanId"
					render={({ field, fieldState }) => (
						<SelectField
							label="Plano de aula"
							options={planOptions}
							value={field.value}
							onChange={field.onChange}
							emptyMessage={NO_PLANS_MESSAGE}
							error={fieldState.error?.message}
						/>
					)}
				/>
			</FormSection>
			{formError ? <FormAlert message={formError} /> : null}
			<Button
				label={submitLabel}
				loading={formState.isSubmitting}
				disabled={!canWrite}
				onPress={submit}
			/>
		</View>
	);
}
