import { useLocalSearchParams, useRouter } from "expo-router";
import Info from "lucide-react-native/icons/info";
import Link from "lucide-react-native/icons/link";
import Pencil from "lucide-react-native/icons/pencil";
import { useState } from "react";
import { Text, View } from "react-native";

import { useAllLessonPlans } from "@/api/lesson-plans";
import { type LessonChanges, useLesson, useUpdateLesson } from "@/api/schedule";
import { CurvedHeader } from "@/components/curved-header";
import { FormSection } from "@/components/form-section";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormAlert, type FormAlertTone } from "@/components/ui/form-alert";
import { IconButton } from "@/components/ui/icon-button";
import { OptionListModal } from "@/components/ui/option-list-modal";
import { ReadOnlyField } from "@/components/ui/read-only-field";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { Colors, TextStyles } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import { apiErrorMessage } from "@/lib/api-error-message";
import { localShortDate, shortTime, toLocal } from "@/lib/dates";
import { lessonPlanOptions, lessonPlanTitle } from "@/lib/lesson-plan-options";

const SCREEN_TITLE = "Dados da Aula";
// No design o cabeçalho muda de nome enquanto a confirmação do cancelamento está aberta.
const CANCEL_SCREEN_TITLE = "Cancelar Aula";
const CANCELED_LABEL = "Cancelada";
const PLAN_FIELD_LABEL = "Plano de aula";
const NO_PLAN_MESSAGE = "Nenhum plano de aula vinculado.";
const UNAVAILABLE_PLAN_TEXT = "Plano de aula indisponível";
const NO_PLANS_TO_LINK_MESSAGE = "Você ainda não tem planos de aula.";
const UNLINK_NOTICE =
	"Desvincular retira a associação desta aula específica sem apagar nada do seu acervo.";
const CANCEL_CONFIRMATION_TITLE = "Tem certeza que deseja cancelar esta aula?";
const CANCEL_CONFIRMATION_MESSAGE =
	"Esta ação cancelará a ocorrência na agenda. O plano de aula associado permanecerá preservado.";
const PLAN_LINKED_MESSAGE = "Plano de aula vinculado.";
const PLAN_UNLINKED_MESSAGE = "Plano de aula desvinculado.";
const LESSON_CANCELED_MESSAGE = "Aula cancelada.";

// O ícone acompanha a altura de linha do texto ao lado, e não o tamanho padrão de ícone.
const NOTICE_ICON_SIZE = TextStyles.caption.lineHeight;

// Qual das ações está a caminho: só o botão dela mostra o progresso.
type LessonAction = "link" | "unlink" | "cancel";

type ActionFeedback = {
	tone: FormAlertTone;
	message: string;
};

export default function LessonScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const goBack = useGoBack("/lesson-plans/lessons");
	const lessonQuery = useLesson(id);
	// Os planos dão o título do plano vinculado e as opções de "Trocar Plano".
	const plansQuery = useAllLessonPlans();
	const updateLesson = useUpdateLesson();
	// Vincular, trocar, desvincular e cancelar gravam no servidor: sem rede, ficam desabilitados.
	// Editar só abre outra tela, e continua liberado.
	const canWrite = useCanWrite();
	const state = useQueryScreenState([lessonQuery, plansQuery]);
	const [isPlanListOpen, setIsPlanListOpen] = useState(false);
	const [isCancelConfirmationOpen, setIsCancelConfirmationOpen] =
		useState(false);
	const [pendingAction, setPendingAction] = useState<LessonAction | null>(null);
	const [feedback, setFeedback] = useState<ActionFeedback | null>(null);

	const lesson = lessonQuery.data;
	const plans = plansQuery.data ?? [];
	const isUpdating = updateLesson.isPending;

	const runAction = (
		action: LessonAction,
		changes: LessonChanges,
		successMessage: string,
	) => {
		setFeedback(null);
		setPendingAction(action);
		updateLesson.mutate(
			{ id, changes },
			{
				onSuccess: () =>
					setFeedback({ tone: "success", message: successMessage }),
				onError: (error) =>
					setFeedback({ tone: "error", message: apiErrorMessage(error) }),
				onSettled: () => {
					setPendingAction(null);
					setIsCancelConfirmationOpen(false);
				},
			},
		);
	};

	const linkPlan = (planId: string) => {
		setIsPlanListOpen(false);
		// Escolher o plano que já está vinculado não muda nada: não há o que enviar.
		if (planId !== lesson?.lesson_plan) {
			runAction("link", { lesson_plan_id: planId }, PLAN_LINKED_MESSAGE);
		}
	};

	const closeCancelConfirmation = () => {
		// Com o cancelamento a caminho, fechar o modal esconderia o andamento e o resultado.
		if (!isUpdating) {
			setIsCancelConfirmationOpen(false);
		}
	};

	return (
		<Screen
			header={
				<CurvedHeader
					title={isCancelConfirmationOpen ? CANCEL_SCREEN_TITLE : SCREEN_TITLE}
					onBackPress={goBack}
				/>
			}
		>
			<View className="gap-four py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando aula"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton />
							<Skeleton />
						</>
					}
				>
					{lesson ? (
						<>
							<View className="flex-row items-center justify-between gap-two">
								<View className="flex-1 gap-one">
									<SectionTitle title={lesson.title} />
									{/* TODO: a marca de aula cancelada não foi desenhada; usa o chip de status,
									com texto, para o estado não depender só de cor. */}
									{lesson.is_canceled ? (
										<Chip
											variant="status"
											tone="error"
											label={CANCELED_LABEL}
										/>
									) : null}
								</View>
								{lesson.is_canceled ? null : (
									<IconButton
										icon={Pencil}
										variant="filled"
										accessibilityLabel="Editar aula"
										onPress={() =>
											router.push({
												pathname: "/lesson-plans/lessons/[id]/edit",
												params: { id },
											})
										}
									/>
								)}
							</View>
							{feedback ? (
								<FormAlert tone={feedback.tone} message={feedback.message} />
							) : null}
							<FormSection title="Informações Básicas" required boxed={false}>
								<ReadOnlyField
									label="Nome da disciplina"
									value={lesson.subject}
								/>
								{/* TODO: a turma é lida de `location`, onde o formulário a grava (`TODO.md` 1.4). */}
								<ReadOnlyField label="Turma" value={lesson.location} />
								<ReadOnlyField
									label="Data da aula"
									value={localShortDate(toLocal(lesson.starts_at))}
								/>
								<View className="flex-row gap-three">
									<View className="flex-1">
										<ReadOnlyField
											label="Hora de Início"
											value={shortTime(lesson.starts_at)}
										/>
									</View>
									<View className="flex-1">
										<ReadOnlyField
											label="Hora de Término"
											value={shortTime(lesson.ends_at)}
										/>
									</View>
								</View>
							</FormSection>
							<FormSection title="Plano Vinculado" boxed={false}>
								{lesson.lesson_plan ? (
									<ReadOnlyField
										label={PLAN_FIELD_LABEL}
										value={
											lessonPlanTitle(plans, lesson.lesson_plan) ??
											UNAVAILABLE_PLAN_TEXT
										}
										icon={Link}
									/>
								) : (
									<Text className="font-sans text-input text-text">
										{NO_PLAN_MESSAGE}
									</Text>
								)}
								{lesson.is_canceled ? null : (
									<LessonPlanActions
										hasPlan={lesson.lesson_plan !== null}
										pendingAction={pendingAction}
										isDisabled={isUpdating || !canWrite}
										onChoosePlanPress={() => setIsPlanListOpen(true)}
										onUnlinkPress={() =>
											runAction(
												"unlink",
												{ lesson_plan_id: null },
												PLAN_UNLINKED_MESSAGE,
											)
										}
									/>
								)}
							</FormSection>
							{lesson.is_canceled ? null : (
								// TODO: no design o link é "Cancelar ou Excluir esta aula"; a exclusão não tem
								// confirmação desenhada e ficou fora desta fase (`TODO.md` 2.9).
								<TextLink
									label="Cancelar esta aula"
									tone="error"
									role="button"
									centered
									disabled={isUpdating || !canWrite}
									onPress={() => setIsCancelConfirmationOpen(true)}
								/>
							)}
							<OptionListModal
								visible={isPlanListOpen}
								label={PLAN_FIELD_LABEL}
								title={PLAN_FIELD_LABEL}
								options={lessonPlanOptions(plans)}
								value={lesson.lesson_plan}
								onSelect={linkPlan}
								onRequestClose={() => setIsPlanListOpen(false)}
								emptyMessage={NO_PLANS_TO_LINK_MESSAGE}
							/>
						</>
					) : null}
				</QueryStateView>
			</View>
			<ConfirmModal
				visible={isCancelConfirmationOpen}
				title={CANCEL_CONFIRMATION_TITLE}
				message={CANCEL_CONFIRMATION_MESSAGE}
				primaryAction={{
					label: "Ok, Cancelar aula.",
					variant: "destructive",
					loading: pendingAction === "cancel",
					// A conexão pode cair com a confirmação já aberta.
					disabled: !canWrite,
					onPress: () =>
						runAction("cancel", { is_canceled: true }, LESSON_CANCELED_MESSAGE),
				}}
				// O design só tem o botão laranja. "Manter aula" está fora do design e foi mantido por
				// decisão da usuária em 13 de outubro de 2026 (`TODO.md` 2.26), para dar saída a quem
				// abriu o modal por engano: o `ConfirmModal` não fecha ao tocar fora, e o iOS não tem
				// botão de voltar do sistema.
				secondaryAction={{
					label: "Manter aula",
					onPress: closeCancelConfirmation,
				}}
				onRequestClose={closeCancelConfirmation}
			/>
		</Screen>
	);
}

type LessonPlanActionsProps = {
	hasPlan: boolean;
	pendingAction: LessonAction | null;
	// Há uma ação a caminho, ou não há conexão para gravar.
	isDisabled: boolean;
	onChoosePlanPress: () => void;
	onUnlinkPress: () => void;
};

// TODO: no design "Trocar Plano" e "Desvincular" são pílulas lilases com ícone; o `Button` não
// tem essa variante nem ícone. Ficam `outline` e `destructive-outline` até a usuária decidir.
function LessonPlanActions({
	hasPlan,
	pendingAction,
	isDisabled,
	onChoosePlanPress,
	onUnlinkPress,
}: LessonPlanActionsProps) {
	if (!hasPlan) {
		return (
			<Button
				variant="outline"
				label="Vincular Plano"
				loading={pendingAction === "link"}
				disabled={isDisabled}
				onPress={onChoosePlanPress}
			/>
		);
	}

	return (
		<>
			<View className="flex-row items-start gap-one">
				<Info size={NOTICE_ICON_SIZE} color={Colors["text-muted"]} />
				<Text className="flex-1 font-sans text-caption text-text-muted">
					{UNLINK_NOTICE}
				</Text>
			</View>
			<View className="flex-row gap-three">
				<View className="flex-1">
					<Button
						variant="outline"
						label="Trocar Plano"
						loading={pendingAction === "link"}
						disabled={isDisabled}
						onPress={onChoosePlanPress}
					/>
				</View>
				<View className="flex-1">
					<Button
						variant="destructive-outline"
						label="Desvincular"
						loading={pendingAction === "unlink"}
						disabled={isDisabled}
						onPress={onUnlinkPress}
					/>
				</View>
			</View>
		</>
	);
}
