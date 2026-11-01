import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextField } from "@/components/ui/text-field";
import { useCanWrite } from "@/hooks/use-can-write";
import { formApiErrors } from "@/lib/form-api-errors";
import { LESSON_PLAN_TEXT_MAX_LENGTH } from "@/lib/form-schemas";

import { FormSection } from "./form-section";

type LessonPlanRefinementFormProps = {
	// Rejeitar com o erro da API marca o campo ou mostra o alerta; o texto digitado fica.
	onSubmit: (instructions: string) => Promise<void>;
};

const SECTION_TITLE = "Refinar este plano";
const INSTRUCTIONS_LABEL = "O que você quer mudar?";
const SUBMIT_LABEL = "Pedir refinamento";
const EXPLANATION =
	"A IARA cria uma nova versão, e este plano continua disponível. Cada pedido conta no limite diário de gerações.";

const API_FIELDS = ["instructions"] as const;

// O `zod` só dá o retorno rápido: quem decide se o plano pode ser refinado é o backend.
const refinementSchema = z.object({
	instructions: z
		.string()
		.trim()
		.min(1, "Informe o que você quer mudar no plano")
		.max(LESSON_PLAN_TEXT_MAX_LENGTH, "O pedido pode ter até 1.000 caracteres"),
});

type RefinementFormValues = z.infer<typeof refinementSchema>;

// TODO: o refinamento não foi desenhado (`TODO.md` Fase 12 e 2.6): o bloco e os textos são
// provisórios.
/** Pedido de uma nova versão do plano concluído. */
export function LessonPlanRefinementForm({
	onSubmit,
}: LessonPlanRefinementFormProps) {
	// Sem rede o envio fica desabilitado, e o campo continua editável com o que foi digitado.
	const canWrite = useCanWrite();
	const [formError, setFormError] = useState<string | null>(null);
	const { control, handleSubmit, setError, reset, formState } =
		useForm<RefinementFormValues>({
			resolver: zodResolver(refinementSchema),
			defaultValues: { instructions: "" },
		});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, API_FIELDS);
		if (fieldErrors.instructions) {
			setError("instructions", { message: fieldErrors.instructions });
		}
		setFormError(formMessage);
	};

	const sendRefinement = handleSubmit(async ({ instructions }) => {
		setFormError(null);
		try {
			await onSubmit(instructions);
			// Quem volta da versão nova cai aqui: o texto antigo convidaria a gastar outra geração.
			reset();
		} catch (error) {
			showFailure(error);
		}
	});

	// O botão dispara o envio e não espera por ele: o andamento chega por `isSubmitting`, e todo
	// erro é tratado dentro do envio.
	const submit = () => {
		void sendRefinement();
	};

	return (
		<View className="gap-three">
			<FormSection title={SECTION_TITLE}>
				<Text className="font-sans text-input text-text">{EXPLANATION}</Text>
				<Controller
					control={control}
					name="instructions"
					render={({ field, fieldState }) => (
						<TextField
							label={INSTRUCTIONS_LABEL}
							required
							multiline
							placeholder="Ex: Inclua uma atividade em grupo"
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
				variant="outline"
				loading={formState.isSubmitting}
				disabled={!canWrite}
				onPress={submit}
			/>
		</View>
	);
}
