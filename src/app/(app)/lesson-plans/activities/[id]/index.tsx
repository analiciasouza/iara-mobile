import { useLocalSearchParams, useRouter } from "expo-router";
import type { LucideIcon } from "lucide-react-native";
import Bell from "lucide-react-native/icons/bell";
import BellDot from "lucide-react-native/icons/bell-dot";
import CircleCheck from "lucide-react-native/icons/circle-check";
import Clock from "lucide-react-native/icons/clock";
import FileCheck from "lucide-react-native/icons/file-check";
import Pencil from "lucide-react-native/icons/pencil";
import Trash from "lucide-react-native/icons/trash";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";

import {
	useActivity,
	useDeleteActivity,
	useLessonsById,
	useUpdateActivity,
} from "@/api/schedule";
import { CurvedHeader } from "@/components/curved-header";
import { QueryStateView } from "@/components/query-state-view";
import { Screen } from "@/components/screen";
import { Chip } from "@/components/ui/chip";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { FormAlert, type FormAlertTone } from "@/components/ui/form-alert";
import { SectionTitle } from "@/components/ui/section-title";
import { Skeleton } from "@/components/ui/skeleton";
import { Colors, Sizes, TextStyles } from "@/constants/theme";
import { useCanWrite } from "@/hooks/use-can-write";
import { useGoBack } from "@/hooks/use-go-back";
import { useQueryScreenState } from "@/hooks/use-query-screen-state";
import {
	activityLessonText,
	activityTypeLabel,
	linkedLessonIds,
} from "@/lib/activity-lesson";
import { apiErrorMessage } from "@/lib/api-error-message";
import { relativeShortDateTime } from "@/lib/dates";
import { reminderLeadLabel } from "@/lib/reminder-lead";

const HEADER_TITLE = "Atividades";
const ACTIVITIES_ROUTE = "/lesson-plans/activities";
const STATUS_LABEL = "Status";
const DONE_OPTION_LABEL = "Concluída";
const NOT_DONE_OPTION_LABEL = "Marcar como não concluída";
const DONE_MESSAGE = "Atividade marcada como concluída.";
const NOT_DONE_MESSAGE = "Atividade marcada como não concluída.";
const DELETE_TITLE = "Excluir esta atividade?";
const DELETE_MESSAGE = "Essa ação não pode ser desfeita.";
// A ação diz o estado do lembrete, com a antecedência, quando ele está ligado ("Lembrete 1 dia
// antes"), e o que ela faz quando está desligado.
const REMINDER_ON_LABEL = "Lembrete";
const REMINDER_OFF_LABEL = "Ativar lembrete";

type ReminderNotice = {
	title: string;
	message?: string;
	icon: LucideIcon;
};

const REMINDER_ENABLED_NOTICE: ReminderNotice = {
	title: "Lembrete ativado!",
	message:
		"Esta atividade possui horário definido e receberá um lembrete no dia e hora programados.",
	icon: BellDot,
};

// TODO: o design só mostra o aviso de lembrete ativado. O título do desativado é da usuária (24 de
// outubro de 2026); sem texto e com o sino vazado da ação desligada é escolha provisória, a
// confirmar.
const REMINDER_DISABLED_NOTICE: ReminderNotice = {
	title: "Lembrete desativado",
	icon: Bell,
};

// O ícone acompanha a altura de linha do texto ao lado, e não o tamanho padrão de ícone.
const CLOCK_ICON_SIZE = TextStyles.caption.lineHeight;

type ActionFeedback = {
	tone: FormAlertTone;
	message: string;
};

export default function ActivityScreen() {
	const { id } = useLocalSearchParams<{ id: string }>();
	const router = useRouter();
	const goBack = useGoBack(ACTIVITIES_ROUTE);
	const activityQuery = useActivity(id);
	const activity = activityQuery.data;
	// A aula vinculada, buscada pelo id, dá a disciplina e a turma.
	const lessonQueries = useLessonsById(
		linkedLessonIds(activity ? [activity] : []),
	);
	const updateActivity = useUpdateActivity();
	const deleteActivity = useDeleteActivity();
	// Mutação própria do lembrete: o progresso dele não aparece nas opções de status.
	const updateReminder = useUpdateActivity();
	const state = useQueryScreenState([activityQuery, ...lessonQueries]);
	const [feedback, setFeedback] = useState<ActionFeedback | null>(null);
	const [isDeleteConfirmationOpen, setIsDeleteConfirmationOpen] =
		useState(false);
	const [isReminderNoticeOpen, setIsReminderNoticeOpen] = useState(false);
	// O último aviso continua no modal enquanto ele fecha.
	const [reminderNotice, setReminderNotice] = useState(REMINDER_ENABLED_NOTICE);
	// O estado que está sendo enviado: só a opção dele mostra o progresso.
	const [sendingDone, setSendingDone] = useState<boolean | null>(null);

	const lessons = lessonQueries.flatMap(({ data }) => (data ? [data] : []));
	const isBusy =
		updateActivity.isPending ||
		deleteActivity.isPending ||
		updateReminder.isPending;
	// Concluir, desfazer, excluir e ligar ou desligar o lembrete gravam: sem rede, ficam
	// desabilitados. Editar só abre outra tela, e continua liberado.
	const canWrite = useCanWrite();
	const isWriteDisabled = isBusy || !canWrite;

	const changeDone = (isDone: boolean) => {
		setFeedback(null);
		setSendingDone(isDone);
		updateActivity.mutate(
			{ id, changes: { is_done: isDone } },
			{
				onSettled: () => setSendingDone(null),
				onSuccess: () =>
					setFeedback({
						tone: "success",
						message: isDone ? DONE_MESSAGE : NOT_DONE_MESSAGE,
					}),
				onError: (error) =>
					setFeedback({ tone: "error", message: apiErrorMessage(error) }),
			},
		);
	};

	const confirmDelete = () => {
		setFeedback(null);
		deleteActivity.mutate(id, {
			// A lista que já está na pilha é reaproveitada, e a invalidação já a buscou de novo.
			onSuccess: () => router.dismissTo(ACTIVITIES_ROUTE),
			onError: (error) => {
				setIsDeleteConfirmationOpen(false);
				setFeedback({ tone: "error", message: apiErrorMessage(error) });
			},
		});
	};

	const closeDeleteConfirmation = () => {
		// Com a exclusão a caminho, fechar o modal esconderia o andamento e o resultado.
		if (!deleteActivity.isPending) {
			setIsDeleteConfirmationOpen(false);
		}
	};

	// A ação mostra o lembrete que a API devolve: se a gravação falha, ela continua como estava.
	const toggleReminder = (reminderEnabled: boolean) => {
		setFeedback(null);
		updateReminder.mutate(
			{ id, changes: { reminder_enabled: reminderEnabled } },
			{
				onSuccess: () => {
					setReminderNotice(
						reminderEnabled
							? REMINDER_ENABLED_NOTICE
							: REMINDER_DISABLED_NOTICE,
					);
					setIsReminderNoticeOpen(true);
				},
				onError: (error) =>
					setFeedback({ tone: "error", message: apiErrorMessage(error) }),
			},
		);
	};

	return (
		<Screen header={<CurvedHeader title={HEADER_TITLE} onBackPress={goBack} />}>
			<View className="gap-four py-four">
				<QueryStateView
					state={state}
					loadingLabel="Carregando atividade"
					skeleton={
						<>
							<Skeleton shape="line" />
							<Skeleton />
						</>
					}
				>
					{activity ? (
						<>
							<View className="flex-row items-center gap-three">
								{/* TODO: no design o ícone é maior que `Sizes.icon`, sem token para o tamanho. */}
								<View className="size-touch items-center justify-center rounded-field bg-surface-mint">
									<FileCheck size={Sizes.icon} color={Colors["primary-dark"]} />
								</View>
								<View className="flex-1 gap-half">
									<SectionTitle title={activity.title} />
									<Text className="font-sans text-caption text-text">
										{activityLessonText(activity.lesson, lessons)}
									</Text>
								</View>
							</View>
							<View className="flex-row flex-wrap items-center gap-three">
								<View className="flex-row items-center gap-one">
									<Clock size={CLOCK_ICON_SIZE} color={Colors.text} />
									<Text className="font-sans text-caption text-text">
										{relativeShortDateTime(activity.starts_at)}
									</Text>
								</View>
								<Chip
									variant="tag"
									label={activityTypeLabel(activity.lesson)}
								/>
							</View>
							{feedback ? (
								<FormAlert tone={feedback.tone} message={feedback.message} />
							) : null}
							<View className="gap-one">
								<Text
									accessibilityRole="header"
									className="font-sans-semibold text-label text-text"
								>
									Descrição
								</Text>
								<Text className="font-sans text-caption text-text">
									{activity.description}
								</Text>
							</View>
							<View className="gap-two">
								<Text
									accessible={false}
									importantForAccessibility="no"
									className="font-sans-semibold text-label text-text"
								>
									{STATUS_LABEL}
								</Text>
								<View
									accessibilityRole="radiogroup"
									accessibilityLabel={STATUS_LABEL}
									className="gap-two"
								>
									<StatusOption
										label={DONE_OPTION_LABEL}
										selected={activity.is_done}
										sending={sendingDone === true}
										disabled={isWriteDisabled}
										onSelect={() => changeDone(true)}
									/>
									<StatusOption
										label={NOT_DONE_OPTION_LABEL}
										selected={!activity.is_done}
										sending={sendingDone === false}
										disabled={isWriteDisabled}
										onSelect={() => changeDone(false)}
									/>
								</View>
							</View>
							<View className="flex-row justify-around">
								<ActionButton
									icon={Pencil}
									label="Editar"
									disabled={isBusy}
									onPress={() =>
										router.push({
											pathname: "/lesson-plans/activities/[id]/edit",
											params: { id },
										})
									}
								/>
								<ActionButton
									icon={Trash}
									label="Excluir"
									disabled={isWriteDisabled}
									onPress={() => setIsDeleteConfirmationOpen(true)}
								/>
								<ActionButton
									icon={Bell}
									label={
										activity.reminder_enabled
											? `${REMINDER_ON_LABEL} ${reminderLeadLabel(activity.reminder_lead_minutes)}`
											: REMINDER_OFF_LABEL
									}
									checked={activity.reminder_enabled}
									busy={updateReminder.isPending}
									disabled={isWriteDisabled}
									onPress={() => toggleReminder(!activity.reminder_enabled)}
								/>
							</View>
						</>
					) : null}
				</QueryStateView>
			</View>
			<ConfirmModal
				visible={isDeleteConfirmationOpen}
				title={DELETE_TITLE}
				message={DELETE_MESSAGE}
				icon={Trash}
				iconColor="neutral"
				primaryAction={{
					label: "Excluir",
					variant: "destructive",
					loading: deleteActivity.isPending,
					// A conexão pode cair com a confirmação já aberta.
					disabled: !canWrite,
					onPress: confirmDelete,
				}}
				secondaryAction={{
					label: "Cancelar",
					onPress: closeDeleteConfirmation,
				}}
				onRequestClose={closeDeleteConfirmation}
			/>
			<ConfirmModal
				visible={isReminderNoticeOpen}
				title={reminderNotice.title}
				message={reminderNotice.message}
				icon={reminderNotice.icon}
				primaryAction={{
					label: "Entendi",
					onPress: () => setIsReminderNoticeOpen(false),
				}}
				onRequestClose={() => setIsReminderNoticeOpen(false)}
			/>
		</Screen>
	);
}

type StatusOptionProps = {
	label: string;
	selected: boolean;
	// Esta é a opção que está sendo enviada: ela mostra o progresso.
	sending: boolean;
	disabled: boolean;
	onSelect: () => void;
};

const STATUS_OPTION_CLASS =
	"min-h-touch flex-row items-center gap-two rounded-full border px-three";

// TODO: o design não mostra os dois botões com a atividade não concluída, nem o estado de envio.
// A opção do estado atual fica em `surface-mint`, a outra em cinza, e tocar na marcada não envia.
function StatusOption({
	label,
	selected,
	sending,
	disabled,
	onSelect,
}: StatusOptionProps) {
	return (
		<Pressable
			accessibilityRole="radio"
			accessibilityLabel={label}
			accessibilityState={{ checked: selected, disabled, busy: sending }}
			disabled={disabled}
			onPress={selected ? undefined : onSelect}
			className={
				selected
					? `${STATUS_OPTION_CLASS} border-surface-mint bg-surface-mint`
					: `${STATUS_OPTION_CLASS} border-neutral bg-surface-input`
			}
		>
			{sending ? (
				<ActivityIndicator color={Colors.text} />
			) : (
				<CircleCheck size={Sizes.icon} color={Colors.text} />
			)}
			<Text className="flex-1 text-center font-sans text-label text-text">
				{label}
			</Text>
		</Pressable>
	);
}

type ActionButtonProps = {
	icon: LucideIcon;
	label: string;
	disabled: boolean;
	// Ação de ligar e desligar: vira um interruptor, com o ícone cheio quando ligada.
	checked?: boolean;
	// A gravação desta ação está a caminho: o ícone dá lugar ao progresso.
	busy?: boolean;
	onPress: () => void;
};

function ActionButton({
	icon: Icon,
	label,
	disabled,
	checked,
	busy = false,
	onPress,
}: ActionButtonProps) {
	const isToggle = checked !== undefined;

	return (
		<Pressable
			accessibilityRole={isToggle ? "switch" : "button"}
			accessibilityLabel={label}
			accessibilityState={{ disabled, checked, busy }}
			disabled={disabled}
			onPress={onPress}
			className="min-h-touch min-w-touch items-center justify-center gap-half px-two"
		>
			{busy ? (
				<ActivityIndicator color={Colors.text} />
			) : (
				<Icon
					size={Sizes.icon}
					color={Colors.text}
					fill={checked ? Colors.text : "none"}
				/>
			)}
			<Text className="font-sans text-caption text-text">{label}</Text>
		</Pressable>
	);
}
