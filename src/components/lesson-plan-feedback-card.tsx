import { zodResolver } from "@hookform/resolvers/zod";
import { useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Text, View } from "react-native";
import { z } from "zod";

import type {
	LessonPlanFeedbackAction,
	LessonPlanFeedbackChoice,
} from "@/api/lesson-plans";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { TextField } from "@/components/ui/text-field";
import { useCanWrite } from "@/hooks/use-can-write";
import {
	INSTRUCTIONS_MAX_LENGTH,
	lessonPlanFeedbackFailure,
} from "@/lib/lesson-plan-feedback";

type LessonPlanFeedbackCardProps = {
	// Rejeitar com o erro da API mostra a mensagem no cartão ou no campo; o texto digitado fica.
	onSubmit: (choice: LessonPlanFeedbackChoice) => Promise<void>;
	// Busca o plano de novo quando a versão na tela ficou para trás.
	onReload: () => void;
	isReloading: boolean;
};

export const FEEDBACK_QUESTION = "Este plano serve?";
const INSTRUCTIONS_LABEL = "O que ajustar?";

// O `zod` só confere preenchimento e tamanho, para dar retorno rápido: quem decide é o backend.
const refinementSchema = z.object({
	instructions: z
		.string()
		.trim()
		.min(1, "Descreva o que ajustar no plano")
		.max(
			INSTRUCTIONS_MAX_LENGTH,
			"Use no máximo 1.000 caracteres para descrever o ajuste",
		),
});

type RefinementInput = z.input<typeof refinementSchema>;
type RefinementOutput = z.output<typeof refinementSchema>;

type CardFailure = { message: string; needsReload: boolean };

function characterCountLabel(length: number): string {
	return `${length} de ${INSTRUCTIONS_MAX_LENGTH} caracteres`;
}

// TODO: o cartão não está em `docs/design/`. A disposição (pergunta, três botões e o campo que abre
// no próprio cartão) é decisão da usuária em 8 de novembro de 2026 (`TODO.md`, Fase 12); as
// variantes dos botões e os textos de apoio são do app.
/**
 * "Este plano serve?" com Sim, Não e Detalhar, para a versão concluída que ainda não teve resposta.
 * Detalhar abre aqui mesmo o campo do ajuste. Enquanto uma resposta está a caminho, nenhum botão
 * aceita toque, e um segundo toque antes do redesenho também não envia de novo.
 */
export function LessonPlanFeedbackCard({
	onSubmit,
	onReload,
	isReloading,
}: LessonPlanFeedbackCardProps) {
	// Sem rede os botões ficam desabilitados, como o "Tentar novamente" do plano com falha.
	const canWrite = useCanWrite();
	const [pendingAction, setPendingAction] =
		useState<LessonPlanFeedbackAction | null>(null);
	// O estado só chega aos botões no próximo desenho: a trava síncrona barra o toque duplo.
	const isSendingRef = useRef(false);
	const [failure, setFailure] = useState<CardFailure | null>(null);
	const [isRefinementOpen, setIsRefinementOpen] = useState(false);
	const { control, handleSubmit, setError } = useForm<
		RefinementInput,
		unknown,
		RefinementOutput
	>({
		resolver: zodResolver(refinementSchema),
		defaultValues: { instructions: "" },
	});

	const send = async (choice: LessonPlanFeedbackChoice) => {
		if (isSendingRef.current) {
			return;
		}
		isSendingRef.current = true;
		setPendingAction(choice.action);
		setFailure(null);
		try {
			await onSubmit(choice);
		} catch (error) {
			const { instructionsError, message, needsReload } =
				lessonPlanFeedbackFailure(error);
			if (instructionsError) {
				setError("instructions", { message: instructionsError });
			}
			setFailure(message ? { message, needsReload } : null);
		} finally {
			isSendingRef.current = false;
			setPendingAction(null);
		}
	};

	const sendRefinement = handleSubmit(({ instructions }) =>
		send({ action: "REFINE", instructions }),
	);

	const reload = () => {
		setFailure(null);
		onReload();
	};

	const isBusy = pendingAction !== null;
	const isDisabled = !canWrite || isBusy;

	return (
		<View className="gap-three rounded-card bg-surface-form p-three">
			<Text
				accessibilityRole="header"
				className="font-sans-semibold text-body text-text"
			>
				{FEEDBACK_QUESTION}
			</Text>
			{/* Três colunas não cabem em tela estreita: com o padding da pílula, "Detalhar" quebrava no
			    meio da palavra. Não e Sim, curtos, dividem a linha; Detalhar vem embaixo, na largura toda. */}
			<View className="gap-two">
				<View className="flex-row gap-two">
					<View className="flex-1">
						<Button
							label="Não"
							variant="outline"
							loading={pendingAction === "REJECT"}
							disabled={isDisabled}
							onPress={() => void send({ action: "REJECT" })}
						/>
					</View>
					<View className="flex-1">
						<Button
							label="Sim"
							loading={pendingAction === "APPROVE"}
							disabled={isDisabled}
							onPress={() => void send({ action: "APPROVE" })}
						/>
					</View>
				</View>
				<Button
					label="Detalhar"
					variant="outline"
					disabled={isDisabled}
					onPress={() => setIsRefinementOpen(true)}
				/>
			</View>
			{isRefinementOpen ? (
				<Controller
					control={control}
					name="instructions"
					render={({ field, fieldState }) => (
						<View className="gap-one">
							<TextField
								label={INSTRUCTIONS_LABEL}
								required
								multiline
								autoFocus
								maxLength={INSTRUCTIONS_MAX_LENGTH}
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
							<Text
								accessibilityLabel={characterCountLabel(field.value.length)}
								className="text-right font-sans text-caption text-text-muted"
							>
								{`${field.value.length}/${INSTRUCTIONS_MAX_LENGTH}`}
							</Text>
						</View>
					)}
				/>
			) : null}
			{isRefinementOpen ? (
				<Button
					label="Enviar ajuste"
					loading={pendingAction === "REFINE"}
					disabled={isDisabled}
					onPress={() => void sendRefinement()}
				/>
			) : null}
			{failure ? <FormAlert message={failure.message} /> : null}
			{failure?.needsReload ? (
				<Button
					label="Recarregar"
					variant="outline"
					loading={isReloading}
					onPress={reload}
				/>
			) : null}
		</View>
	);
}
