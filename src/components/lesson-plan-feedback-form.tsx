import { zodResolver } from "@hookform/resolvers/zod";
import Check from "lucide-react-native/icons/check";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Pressable, Text, View } from "react-native";
import { z } from "zod";

import type {
	LessonPlanFeedback,
	LessonPlanFeedbackAnswers,
	LessonPlanRating,
} from "@/api/lesson-plans";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextField } from "@/components/ui/text-field";
import { Colors, Sizes } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { formApiErrors } from "@/lib/form-api-errors";
import { LESSON_PLAN_TEXT_MAX_LENGTH } from "@/lib/form-schemas";

import { FormSection } from "./form-section";

type LessonPlanFeedbackFormProps = {
	// Avaliação atual do plano. `undefined` vem de plano salvo no cache persistido antes de o campo
	// existir, e o cache não tem versão: vale como sem avaliação.
	feedback: LessonPlanFeedback | null | undefined;
	// Rejeitar com o erro da API marca os campos ou mostra o alerta; o formulário não é limpo.
	onSubmit: (answers: LessonPlanFeedbackAnswers) => Promise<LessonPlanFeedback>;
};

const SECTION_TITLE = "Avaliar este plano";
const RATING_GROUP_LABEL = "Como foi este plano?";
const COMMENT_LABEL = "Comentário";
const SUBMIT_LABEL = "Salvar avaliação";
const SAVED_MESSAGE = "Avaliação salva.";

const RATING_LABEL: Record<LessonPlanRating, string> = {
	POSITIVE: "Bom",
	NEGATIVE: "Ruim",
};

const RATINGS = ["POSITIVE", "NEGATIVE"] as const;

const API_FIELDS = ["rating", "comment"] as const;

// O `zod` só dá o retorno rápido: quem decide se o plano pode ser avaliado é o backend.
const feedbackSchema = z.object({
	rating: z
		.enum(RATINGS)
		.nullable()
		.transform((rating, context) => {
			if (rating === null) {
				context.issues.push({
					code: "custom",
					message: "Escolha Bom ou Ruim",
					input: rating,
				});
				return z.NEVER;
			}
			return rating;
		}),
	comment: z
		.string()
		.trim()
		.max(
			LESSON_PLAN_TEXT_MAX_LENGTH,
			"O comentário pode ter até 1.000 caracteres",
		),
});

type FeedbackFormInput = z.input<typeof feedbackSchema>;
type FeedbackFormOutput = z.output<typeof feedbackSchema>;

function formOf(
	feedback: LessonPlanFeedback | null | undefined,
): FeedbackFormInput {
	return { rating: feedback?.rating ?? null, comment: feedback?.comment ?? "" };
}

// TODO: a avaliação não foi desenhada (`TODO.md` Fase 12 e 2.6): o bloco e os textos são
// provisórios.
/**
 * Avaliação do plano concluído: "Bom" ou "Ruim" e comentário opcional. O formulário abre com o
 * comentário atual porque ele é reenviado junto com a nota: sem isso, trocar a nota o apagaria.
 */
export function LessonPlanFeedbackForm({
	feedback,
	onSubmit,
}: LessonPlanFeedbackFormProps) {
	// Sem rede o envio fica desabilitado, e os campos continuam editáveis com o que foi digitado.
	const canWrite = useCanWrite();
	const [formError, setFormError] = useState<string | null>(null);
	const [wasSaved, setWasSaved] = useState(false);
	const { control, handleSubmit, setError, reset, formState } = useForm<
		FeedbackFormInput,
		unknown,
		FeedbackFormOutput
	>({
		resolver: zodResolver(feedbackSchema),
		// O plano aberto do cache pode ser atualizado pela busca que vem depois. O formulário segue
		// a avaliação do servidor, sem tocar no que a pessoa já alterou.
		values: formOf(feedback),
		resetOptions: { keepDirtyValues: true },
	});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		for (const field of API_FIELDS) {
			const message = fieldErrors[field];
			if (message) {
				setError(field, { message });
			}
		}
		setFormError(formMessage);
	};

	const sendFeedback = handleSubmit(async (answers) => {
		setFormError(null);
		setWasSaved(false);
		try {
			const savedFeedback = await onSubmit(answers);
			// `reset` herda `resetOptions`: o que acabou de ser salvo não conta mais como alteração.
			reset(formOf(savedFeedback), { keepDirtyValues: false });
			setWasSaved(true);
		} catch (error) {
			showFailure(error);
		}
	});

	// O botão dispara o envio e não espera por ele: o andamento chega por `isSubmitting`, e todo
	// erro é tratado dentro do envio.
	const submit = () => {
		void sendFeedback();
	};

	return (
		<View className="gap-three">
			<FormSection title={SECTION_TITLE}>
				{feedback ? (
					<Text className="font-sans text-input text-text">
						Avaliação atual: {RATING_LABEL[feedback.rating]}
					</Text>
				) : null}
				<Controller
					control={control}
					name="rating"
					render={({ field, fieldState }) => (
						<RatingSelector
							value={field.value}
							onChange={field.onChange}
							error={fieldState.error?.message}
						/>
					)}
				/>
				<Controller
					control={control}
					name="comment"
					render={({ field, fieldState }) => (
						<TextField
							label={COMMENT_LABEL}
							optional
							multiline
							placeholder="Conte o que funcionou ou o que faltou"
							value={field.value}
							onChangeText={field.onChange}
							onBlur={field.onBlur}
							error={fieldState.error?.message}
						/>
					)}
				/>
			</FormSection>
			{formError ? <FormAlert message={formError} /> : null}
			{/* Depois de qualquer alteração, a confirmação já não vale para o que está na tela. */}
			{wasSaved && !formState.isDirty ? (
				<FormAlert message={SAVED_MESSAGE} tone="success" />
			) : null}
			<Button
				label={SUBMIT_LABEL}
				loading={formState.isSubmitting}
				disabled={!canWrite}
				onPress={submit}
			/>
		</View>
	);
}

type RatingSelectorProps = {
	value: LessonPlanRating | null;
	onChange: (rating: LessonPlanRating) => void;
	error: string | undefined;
};

function RatingSelector({ value, onChange, error }: RatingSelectorProps) {
	return (
		<View className="gap-one">
			<Text
				// O grupo já anuncia o nome: deixar o texto acessível faria o leitor de tela lê-lo duas vezes.
				accessible={false}
				importantForAccessibility="no"
				className="font-sans-medium text-label text-text"
			>
				{RATING_GROUP_LABEL}
			</Text>
			<View
				accessibilityRole="radiogroup"
				accessibilityLabel={RATING_GROUP_LABEL}
				className="flex-row gap-three"
			>
				{RATINGS.map((rating) => (
					<RatingOption
						key={rating}
						label={RATING_LABEL[rating]}
						selected={value === rating}
						onPress={() => onChange(rating)}
					/>
				))}
			</View>
			{error ? <FormAlert message={error} /> : null}
		</View>
	);
}

type RatingOptionProps = {
	label: string;
	selected: boolean;
	onPress: () => void;
};

const OPTION_CLASS =
	"min-h-touch flex-1 flex-row items-center justify-center gap-two rounded-field border px-three";

function RatingOption({ label, selected, onPress }: RatingOptionProps) {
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
			{/* A marca mostra a escolha sem depender da cor. */}
			{selected ? (
				<Check size={Sizes.icon} color={Colors["on-primary"]} />
			) : null}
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
