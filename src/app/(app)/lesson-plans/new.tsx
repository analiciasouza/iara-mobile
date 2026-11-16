import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { View } from "react-native";
import { z } from "zod";

import { useCurrentUser } from "@/api/auth";
import { useCreateLessonPlan } from "@/api/lesson-plans";
import { AnswerCard } from "@/components/answer-card";
import { ChatBubble } from "@/components/chat-bubble";
import { CurvedHeader } from "@/components/curved-header";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormAlert } from "@/components/ui/form-alert";
import { OfflineNotice } from "@/components/ui/offline-notice";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { formApiErrors } from "@/lib/form-api-errors";

// O `zod` só confere o preenchimento, para dar retorno rápido: a regra é do backend.
const answersSchema = z.object({
	subject: z.string().trim().min(1, "Informe a disciplina"),
	grade: z.string().trim().min(1, "Informe a turma e o ano"),
	title: z.string().trim().min(1, "Informe o título da aula"),
	topic: z
		.string()
		.trim()
		.min(1, "Informe o conceito ou objeto de conhecimento da aula"),
});

type AnswersForm = z.infer<typeof answersSchema>;

const ANSWER_FIELDS = ["subject", "grade", "title", "topic"] as const;

// Mesmo limite de `grade` no schema da API (`maxLength`); quem valida continua sendo o backend.
const GRADE_MAX_LENGTH = 50;

const SCREEN_TITLE = "Criar Plano com IARA";
const GREETING_INVITATION =
	"👋 Vamos montar seu plano de aula personalizado. Basta confirmar ou ajustar os pontos abaixo:";
const SUBJECT_AND_CLASS_QUESTION =
	"Qual é a disciplina e para qual turma planejaremos?";
const TITLE_AND_TOPIC_QUESTION =
	"Excelente! Qual é o tema central e como gostaria de titular a aula?";
const PLAN_BEING_CREATED_TITLE =
	"Seu plano de aula está sendo criado nesse momento!";
const PLAN_BEING_CREATED_MESSAGE =
	"Nossa IA está preparando seu plano de aula. Você poderá acompanhar o progresso e acessá-lo assim que estiver pronto em Planos de aula.";

const ANSWER_BLOCK_CLASS = "gap-three rounded-card bg-surface-form p-three";

// TODO: no design a IARA diz "Olá, Professora Alessandra!". A API não informa o tratamento
// (`GET /auth/me/` só tem `name`), então a saudação usa o nome como ele vem.
function greetingFor(name: string | undefined): string {
	return name
		? `Olá, ${name}! ${GREETING_INVITATION}`
		: `Olá! ${GREETING_INVITATION}`;
}

export default function NewLessonPlanScreen() {
	const router = useRouter();
	const goBack = useGoBack("/lesson-plans");
	const { data: currentUser } = useCurrentUser();
	const createPlan = useCreateLessonPlan();
	// Sem rede o envio fica desabilitado, e as respostas continuam editáveis com o que foi digitado.
	const canWrite = useCanWrite();
	const [formError, setFormError] = useState<string | null>(null);
	const [createdPlanId, setCreatedPlanId] = useState<string | null>(null);
	const { control, handleSubmit, setError } = useForm<AnswersForm>({
		resolver: zodResolver(answersSchema),
		defaultValues: { subject: "", grade: "", title: "", topic: "" },
	});

	const showFailure = (error: unknown) => {
		const { fieldErrors, formMessage } = formApiErrors(error, ANSWER_FIELDS);
		for (const field of ANSWER_FIELDS) {
			const message = fieldErrors[field];
			if (message) {
				setError(field, { message });
			}
		}
		setFormError(formMessage);
	};

	const sendAnswers = handleSubmit((answers) => {
		setFormError(null);
		createPlan.mutate(answers, {
			onSuccess: (plan) => setCreatedPlanId(plan.id),
			onError: showFailure,
		});
	});

	// O botão dispara o envio e não espera por ele: o andamento chega por `isPending`, e todo
	// erro é tratado dentro do envio.
	const submit = () => {
		void sendAnswers();
	};

	// O detalhe ocupa o lugar desta tela na pilha da aba: o voltar cai na tela Planos de Aula,
	// que fica por baixo mesmo quando a criação foi aberta pelo Início (`useOpenInAnotherTab`).
	const followPlan = (planId: string) => {
		router.replace({ pathname: "/lesson-plans/[id]", params: { id: planId } });
	};

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-three py-four">
				{canWrite ? null : <OfflineNotice />}
				<ChatBubble message={greetingFor(currentUser?.name)} />
				<ChatBubble message={SUBJECT_AND_CLASS_QUESTION} />
				<View className={ANSWER_BLOCK_CLASS}>
					<Controller
						control={control}
						name="subject"
						render={({ field, fieldState }) => (
							<AnswerCard
								label="Disciplina"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
					<Controller
						control={control}
						name="grade"
						render={({ field, fieldState }) => (
							<AnswerCard
								label="Turma & ano"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								maxLength={GRADE_MAX_LENGTH}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				<ChatBubble message={TITLE_AND_TOPIC_QUESTION} />
				<View className={ANSWER_BLOCK_CLASS}>
					<Controller
						control={control}
						name="title"
						render={({ field, fieldState }) => (
							<AnswerCard
								label="Qual título da aula?"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
					<Controller
						control={control}
						name="topic"
						render={({ field, fieldState }) => (
							<AnswerCard
								label="Qual conceito / objeto do conhecimento da aula?"
								value={field.value}
								onChangeText={field.onChange}
								onBlur={field.onBlur}
								error={fieldState.error?.message}
							/>
						)}
					/>
				</View>
				{formError ? <FormAlert message={formError} /> : null}
				<Button
					label="Gerar Plano de Aula"
					loading={createPlan.isPending}
					disabled={!canWrite}
					onPress={submit}
				/>
			</View>
			{createdPlanId ? (
				<ConfirmModal
					visible
					title={PLAN_BEING_CREATED_TITLE}
					message={PLAN_BEING_CREATED_MESSAGE}
					primaryAction={{
						label: "Ok, Entendi.",
						onPress: () => followPlan(createdPlanId),
					}}
					onRequestClose={() => followPlan(createdPlanId)}
				/>
			) : null}
		</Screen>
	);
}
