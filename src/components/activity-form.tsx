import { zodResolver } from "@hookform/resolvers/zod";
import type { LucideIcon } from "lucide-react-native";
import BookOpen from "lucide-react-native/icons/book-open";
import Scroll from "lucide-react-native/icons/scroll";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, View } from "react-native";
import { z } from "zod";

import type { Activity, ReminderLeadMinutes } from "@/api/schedule";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { FormAlert } from "@/components/ui/form-alert";
import { OptionListModal } from "@/components/ui/option-list-modal";
import { SelectField, type SelectOption } from "@/components/ui/select-field";
import { TextField } from "@/components/ui/text-field";
import { TimeField } from "@/components/ui/time-field";
import { Colors, type ColorToken, Sizes } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { STANDALONE_LABEL, WITH_LESSON_LABEL } from "@/lib/activity-lesson";
import { toLocal, toUtcIso, withLocalTime } from "@/lib/dates";
import { formApiErrors } from "@/lib/form-api-errors";
import { requiredDate } from "@/lib/form-schemas";
import {
	DEFAULT_REMINDER_LEAD_MINUTES,
	isReminderLeadMinutes,
	REMINDER_LEAD_OPTIONS,
} from "@/lib/reminder-lead";

import { FormSection } from "./form-section";

/** O que o formulário entrega, já com o horário em UTC ISO 8601. */
export type ActivityFormValues = {
	title: string;
	description: string;
	startsAt: string;
	lessonId: string | null;
	reminderLeadMinutes: ReminderLeadMinutes;
};

type ActivityFormProps = {
	// Atividade que preenche o formulário na edição; sem ela, o formulário abre vazio.
	initialActivity?: Activity;
	// Dia, em relógio local, que já vem escolhido no formulário vazio, como o dia aberto na Agenda.
	initialDate?: Date | null;
	lessonOptions: readonly SelectOption<string>[];
	// Avisam a tela da data e da aula escolhidas: as opções de aula dependem das duas.
	onDateChange?: (localDay: Date) => void;
	onLessonChange?: (lessonId: string | null) => void;
	// Rejeitar com o erro da API marca os campos e mostra o alerta; o formulário não é limpo.
	onSubmit: (values: ActivityFormValues) => Promise<void>;
};

const LESSON_LABEL = "Vincular a uma aula";
const TYPE_LABEL = "Tipo de atividade";
// O PDF repete "Tipo de atividade" neste grupo por engano; a correção da p. 17 é "Data e horário"
// (`TODO.md` 2.16).
const DATE_AND_TIME_LABEL = "Data e horário";
const NO_LESSONS_MESSAGE = "Você ainda não tem aulas.";
const SUBMIT_LABEL = "Salvar";
const REMINDER_LEAD_LABEL = "Lembrar";
// Decisão da usuária (15 de novembro de 2026): com o lembrete desligado, a antecedência continua
// à vista, com o valor guardado, mas não muda por aqui.
const REMINDER_OFF_HELPER_TEXT = "Lembrete desativado";

// O `zod` só confere preenchimento e formato, para dar retorno rápido: a regra é do backend.
// A descrição é opcional na API, mas obrigatória no app, por decisão da usuária (14 e 24 de
// outubro de 2026, `TODO.md` 1.5), em vez de mandar texto vazio.
const activitySchema = z.object({
	title: z.string().trim().min(1, "Informe o título da atividade"),
	lessonId: z.string().nullable(),
	date: requiredDate("Informe a data da atividade"),
	time: requiredDate("Informe o horário da atividade"),
	description: z.string().trim().min(1, "Informe a descrição da atividade"),
	reminderLeadMinutes: z.custom<ReminderLeadMinutes>(
		isReminderLeadMinutes,
		"Escolha quando lembrar",
	),
});

type ActivityFormInput = z.input<typeof activitySchema>;
type ActivityFormOutput = z.output<typeof activitySchema>;
type ActivityFormField = keyof ActivityFormInput;

// O backend aponta o erro pelo nome do campo dele; o horário não tem campo próprio na API.
const FORM_FIELD_BY_API_FIELD = {
	title: "title",
	description: "description",
	starts_at: "date",
	lesson_id: "lessonId",
	reminder_lead_minutes: "reminderLeadMinutes",
} as const satisfies Record<string, ActivityFormField>;

type ApiField = keyof typeof FORM_FIELD_BY_API_FIELD;

const API_FIELDS = Object.keys(FORM_FIELD_BY_API_FIELD) as ApiField[];

const EMPTY_FORM: ActivityFormInput = {
	title: "",
	lessonId: null,
	date: null,
	time: null,
	description: "",
	reminderLeadMinutes: DEFAULT_REMINDER_LEAD_MINUTES,
};

function formOf(activity: Activity): ActivityFormInput {
	const localStart = toLocal(activity.starts_at);

	return {
		title: activity.title,
		lessonId: activity.lesson,
		date: localStart,
		time: localStart,
		description: activity.description,
		reminderLeadMinutes: activity.reminder_lead_minutes,
	};
}

function valuesOf({
	title,
	lessonId,
	date,
	time,
	description,
	reminderLeadMinutes,
}: ActivityFormOutput): ActivityFormValues {
	return {
		title,
		description,
		startsAt: toUtcIso(withLocalTime(date, time)),
		lessonId,
		reminderLeadMinutes,
	};
}

/** Formulário do cadastro e da edição de atividade: os mesmos campos, com o botão "Salvar". */
export function ActivityForm({
	initialActivity,
	initialDate = null,
	lessonOptions,
	onDateChange,
	onLessonChange,
	onSubmit,
}: ActivityFormProps) {
	// Sem rede o envio fica desabilitado, e os campos continuam editáveis com o que foi digitado.
	const canWrite = useCanWrite();
	// Só a edição traz o lembrete desligado: o cadastro sempre cria a atividade com ele ligado.
	const isReminderOff = initialActivity?.reminder_enabled === false;
	const [formError, setFormError] = useState<string | null>(null);
	const [isLessonListOpen, setIsLessonListOpen] = useState(false);
	const { control, handleSubmit, setError, formState } = useForm<
		ActivityFormInput,
		unknown,
		ActivityFormOutput
	>({
		resolver: zodResolver(activitySchema),
		defaultValues: initialActivity
			? formOf(initialActivity)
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

	const sendActivity = handleSubmit(async (activity) => {
		setFormError(null);
		try {
			await onSubmit(valuesOf(activity));
		} catch (error) {
			showFailure(error);
		}
	});

	// O botão dispara o envio e não espera por ele: o andamento chega por `isSubmitting`, e todo
	// erro é tratado dentro do envio.
	const submit = () => {
		void sendActivity();
	};

	return (
		<View className="gap-four">
			<FormSection>
				<Controller
					control={control}
					name="title"
					render={({ field, fieldState }) => (
						<TextField
							label="Título da atividade"
							required
							placeholder="Ex: Leitura do Cap. 4"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="lessonId"
					render={({ field, fieldState }) => {
						const changeLesson = (lessonId: string | null) => {
							field.onChange(lessonId);
							onLessonChange?.(lessonId);
						};
						return (
							<>
								<SelectField
									label={LESSON_LABEL}
									optional
									placeholder="Selecione uma aula"
									options={lessonOptions}
									value={field.value}
									onChange={changeLesson}
									emptyMessage={NO_LESSONS_MESSAGE}
									error={fieldState.error?.message}
								/>
								<ActivityTypeSelector
									hasLesson={field.value !== null}
									// Sem aula escolhida, "Com aula" abre a mesma lista do campo acima: o tipo não é
									// campo da API, ele decorre de haver aula vinculada.
									onWithLessonPress={() => setIsLessonListOpen(true)}
									onStandalonePress={() => changeLesson(null)}
								/>
								<OptionListModal
									visible={isLessonListOpen}
									label={LESSON_LABEL}
									title={LESSON_LABEL}
									options={lessonOptions}
									value={field.value}
									onSelect={(lessonId) => {
										changeLesson(lessonId);
										setIsLessonListOpen(false);
									}}
									onRequestClose={() => setIsLessonListOpen(false)}
									emptyMessage={NO_LESSONS_MESSAGE}
								/>
							</>
						);
					}}
				/>
				<View className="gap-one">
					<Text className="font-sans-medium text-label text-text">
						{DATE_AND_TIME_LABEL}
					</Text>
					<View className="flex-row gap-three">
						<View className="flex-1">
							<Controller
								control={control}
								name="date"
								render={({ field, fieldState }) => (
									<DateField
										label="Data da atividade"
										labelHidden
										value={field.value}
										onChange={(localDay) => {
											field.onChange(localDay);
											onDateChange?.(localDay);
										}}
										error={fieldState.error?.message}
									/>
								)}
							/>
						</View>
						<View className="flex-1">
							<Controller
								control={control}
								name="time"
								render={({ field, fieldState }) => (
									<TimeField
										label="Horário da atividade"
										labelHidden
										value={field.value}
										onChange={field.onChange}
										error={fieldState.error?.message}
									/>
								)}
							/>
						</View>
					</View>
				</View>
				<Controller
					control={control}
					name="reminderLeadMinutes"
					render={({ field, fieldState }) => (
						<SelectField
							label={REMINDER_LEAD_LABEL}
							options={REMINDER_LEAD_OPTIONS}
							value={field.value}
							onChange={field.onChange}
							disabled={isReminderOff}
							helperText={isReminderOff ? REMINDER_OFF_HELPER_TEXT : undefined}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="description"
					render={({ field, fieldState }) => (
						<TextField
							label="Descrição"
							required
							multiline
							placeholder="Adicione mais detalhes sobre a atividade"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
			</FormSection>
			{formError ? <FormAlert message={formError} /> : null}
			<Button
				label={SUBMIT_LABEL}
				loading={formState.isSubmitting}
				disabled={!canWrite}
				onPress={submit}
			/>
		</View>
	);
}

type ActivityTypeSelectorProps = {
	hasLesson: boolean;
	onWithLessonPress: () => void;
	onStandalonePress: () => void;
};

// TODO: o design não mostra o que acontece ao tocar em "Com aula" ou "Avulsa", e no quadro
// preenchido "Com aula" aparece marcado sem aula escolhida. Aqui o tipo segue a aula vinculada:
// "Avulsa" desfaz o vínculo, e "Com aula" sem aula abre a lista de aulas.
function ActivityTypeSelector({
	hasLesson,
	onWithLessonPress,
	onStandalonePress,
}: ActivityTypeSelectorProps) {
	return (
		<View className="gap-one">
			<Text
				// O grupo já anuncia o nome: deixar o texto acessível faria o leitor de tela lê-lo duas vezes.
				accessible={false}
				importantForAccessibility="no"
				className="font-sans-medium text-label text-text"
			>
				{TYPE_LABEL}
			</Text>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel={TYPE_LABEL}
				className="flex-row gap-three"
			>
				<ActivityTypeOption
					label={WITH_LESSON_LABEL}
					icon={BookOpen}
					selected={hasLesson}
					onPress={hasLesson ? undefined : onWithLessonPress}
				/>
				<ActivityTypeOption
					label={STANDALONE_LABEL}
					icon={Scroll}
					selected={!hasLesson}
					onPress={hasLesson ? onStandalonePress : undefined}
				/>
			</View>
		</View>
	);
}

type ActivityTypeOptionProps = {
	label: string;
	icon: LucideIcon;
	selected: boolean;
	// Sem ação, a opção já está marcada e tocar nela não muda nada.
	onPress?: () => void;
};

const OPTION_CLASS =
	"min-h-field flex-1 flex-row items-center justify-center gap-two rounded-field border px-three";

function ActivityTypeOption({
	label,
	icon: Icon,
	selected,
	onPress,
}: ActivityTypeOptionProps) {
	const contentColor: ColorToken = selected ? "on-primary" : "text";

	return (
		<Pressable
			accessibilityRole="radio"
			accessibilityLabel={label}
			accessibilityState={{ checked: selected }}
			onPress={onPress}
			className={
				selected
					? `${OPTION_CLASS} border-primary bg-primary`
					: `${OPTION_CLASS} border-border bg-background`
			}
		>
			<Icon size={Sizes.icon} color={Colors[contentColor]} />
			<Text
				className={
					selected
						? "font-sans text-input text-on-primary"
						: "font-sans text-input text-text"
				}
			>
				{label}
			</Text>
		</Pressable>
	);
}
