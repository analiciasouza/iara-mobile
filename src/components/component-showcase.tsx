// TODO: conteúdo provisório. Esta vitrine existe só para a conferência visual dos componentes
// da Fase 2 em aparelho ou emulador e sai quando a tela Meu Perfil for implementada (Fase 9).
// Ver `TODO.md` 5.18.
import Bell from "lucide-react-native/icons/bell";
import Pencil from "lucide-react-native/icons/pencil";
import Trash from "lucide-react-native/icons/trash";
import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";

import { useIsOnline } from "@/hooks/use-is-online";

import { CurvedHeader } from "./curved-header";
import { Screen } from "./screen";
import { Button, type ButtonVariant } from "./ui/button";
import { Chip, type ChipTone } from "./ui/chip";
import { ConfirmModal } from "./ui/confirm-modal";
import { DateField } from "./ui/date-field";
import { EmptyState } from "./ui/empty-state";
import { ErrorState } from "./ui/error-state";
import { IconButton } from "./ui/icon-button";
import { LoadingState } from "./ui/loading-state";
import { OfflineNotice } from "./ui/offline-notice";
import { PasswordField } from "./ui/password-field";
import { SectionTitle } from "./ui/section-title";
import { SelectField, type SelectOption } from "./ui/select-field";
import { Skeleton } from "./ui/skeleton";
import { TextField } from "./ui/text-field";
import { TimeField } from "./ui/time-field";

type ComponentShowcaseProps = {
	onBackPress: () => void;
	// O "Sair" da vitrine é o único botão dela que age de verdade: encerra a sessão enquanto a
	// tela Configurações, dona dessa ação no design, não existe (Fase 9).
	onSignOutPress: () => void;
	isSigningOut?: boolean;
};

type OpenModal = "notice" | "delete" | null;

const BUTTON_VARIANTS: { variant: ButtonVariant; label: string }[] = [
	{ variant: "primary", label: "Criar aula" },
	{ variant: "outline", label: "Ver detalhes" },
	{ variant: "destructive", label: "Ok, Cancelar aula." },
	{ variant: "neutral", label: "Cancelar" },
	{ variant: "text", label: "Esqueceu a senha?" },
];

const CLASS_OPTIONS: SelectOption<string>[] = [
	{ label: "6º ano A", value: "6a" },
	{ label: "7º ano B", value: "7b" },
	{ label: "8º ano C", value: "8c" },
];

const FILTERS = ["Todas", "Hoje", "Esta semana"] as const;
type Filter = (typeof FILTERS)[number];

const STATUS_CHIPS: { tone: ChipTone; label: string }[] = [
	{ tone: "success", label: "Concluído" },
	{ tone: "warning", label: "Em andamento" },
	{ tone: "error", label: "Cancelada" },
];

const SAMPLE_FIELD_ERROR = "Informe o tema da aula";
const SAMPLE_ERROR_MESSAGE =
	"Não foi possível carregar as aulas. Verifique sua conexão e tente novamente.";

// Os controles da vitrine existem para serem vistos e tocados: a maioria não dispara nada.
function ignorePress() {}

type ShowcaseSectionProps = {
	title: string;
	children: ReactNode;
};

function ShowcaseSection({ title, children }: ShowcaseSectionProps) {
	return (
		<View className="gap-three">
			<SectionTitle title={title} />
			{children}
		</View>
	);
}

export function ComponentShowcase({
	onBackPress,
	onSignOutPress,
	isSigningOut = false,
}: ComponentShowcaseProps) {
	const isOnline = useIsOnline();
	const [subjectName, setSubjectName] = useState("");
	const [description, setDescription] = useState("");
	const [lessonTopic, setLessonTopic] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [classId, setClassId] = useState<string | null>(null);
	const [lessonDate, setLessonDate] = useState<Date | null>(null);
	const [lessonTime, setLessonTime] = useState<Date | null>(null);
	const [selectedFilter, setSelectedFilter] = useState<Filter>(FILTERS[0]);
	const [openModal, setOpenModal] = useState<OpenModal>(null);

	const closeModal = () => setOpenModal(null);

	return (
		<Screen
			header={<CurvedHeader title="Componentes" onBackPress={onBackPress} />}
		>
			<View className="gap-five py-four">
				<ShowcaseSection title="Botões">
					{BUTTON_VARIANTS.map(({ variant, label }) => (
						<Button
							key={variant}
							label={label}
							variant={variant}
							onPress={ignorePress}
						/>
					))}
					<Button
						label="Sair"
						variant="destructive-outline"
						loading={isSigningOut}
						onPress={onSignOutPress}
					/>
					<Button label="Desabilitado" disabled onPress={ignorePress} />
					<Button label="Carregando" loading onPress={ignorePress} />
				</ShowcaseSection>

				<ShowcaseSection title="Campos de formulário">
					<View className="gap-three rounded-card bg-surface-form p-three">
						<TextField
							label="Nome da disciplina"
							required
							placeholder="Ex.: História"
							value={subjectName}
							onChangeText={setSubjectName}
						/>
						<TextField
							label="Descrição"
							optional
							placeholder="Descreva a aula"
							value={description}
							onChangeText={setDescription}
						/>
						<TextField
							label="Tema da aula"
							required
							error={SAMPLE_FIELD_ERROR}
							value={lessonTopic}
							onChangeText={setLessonTopic}
						/>
						<SelectField
							label="Turma"
							required
							options={CLASS_OPTIONS}
							value={classId}
							onChange={setClassId}
						/>
						<DateField
							label="Data"
							required
							value={lessonDate}
							onChange={setLessonDate}
						/>
						<TimeField
							label="Horário"
							required
							value={lessonTime}
							onChange={setLessonTime}
						/>
					</View>
				</ShowcaseSection>

				<ShowcaseSection title="Campos de autenticação">
					<TextField
						label="E-mail"
						variant="filled"
						placeholder="Digite seu e-mail"
						keyboardType="email-address"
						autoCapitalize="none"
						value={email}
						onChangeText={setEmail}
					/>
					<PasswordField
						label="Senha"
						variant="filled"
						placeholder="Digite sua senha"
						value={password}
						onChangeText={setPassword}
					/>
				</ShowcaseSection>

				<ShowcaseSection title="Chips">
					<View className="flex-row flex-wrap gap-two">
						{FILTERS.map((filter) => (
							<Chip
								key={filter}
								variant="filter"
								label={filter}
								selected={filter === selectedFilter}
								onPress={() => setSelectedFilter(filter)}
							/>
						))}
					</View>
					<View className="flex-row flex-wrap gap-two">
						{STATUS_CHIPS.map(({ tone, label }) => (
							<Chip key={tone} variant="status" tone={tone} label={label} />
						))}
					</View>
					<Chip variant="tag" label="Mindfulness" />
				</ShowcaseSection>

				<ShowcaseSection title="Botões de ícone">
					<View className="flex-row gap-two">
						<IconButton
							icon={Pencil}
							accessibilityLabel="Editar"
							onPress={ignorePress}
						/>
						<IconButton
							icon={Trash}
							accessibilityLabel="Excluir item"
							color="destructive"
							onPress={ignorePress}
						/>
						<IconButton
							icon={Bell}
							accessibilityLabel="Notificações"
							disabled
							onPress={ignorePress}
						/>
					</View>
				</ShowcaseSection>

				<ShowcaseSection title="Modais">
					<Button
						label="Abrir modal de aviso"
						variant="outline"
						onPress={() => setOpenModal("notice")}
					/>
					<Button
						label="Abrir modal de exclusão"
						variant="destructive-outline"
						onPress={() => setOpenModal("delete")}
					/>
				</ShowcaseSection>

				<ShowcaseSection title="Estado vazio">
					<EmptyState
						message="Nenhuma aula esta semana"
						action={{ label: "Cadastrar aula", onPress: ignorePress }}
					/>
				</ShowcaseSection>

				<ShowcaseSection title="Carregando">
					<LoadingState label="Carregando aulas" />
					<LoadingState label="Carregando detalhes">
						<Skeleton shape="line" />
						<Skeleton shape="line" />
					</LoadingState>
				</ShowcaseSection>

				<ShowcaseSection title="Erro">
					<ErrorState message={SAMPLE_ERROR_MESSAGE} onRetry={ignorePress} />
				</ShowcaseSection>

				<ShowcaseSection title="Sem conexão">
					<OfflineNotice />
					<Text className="font-sans text-caption text-text-muted">
						{isOnline
							? "Rede deste aparelho agora: conectado."
							: "Rede deste aparelho agora: sem conexão."}
					</Text>
				</ShowcaseSection>
			</View>

			<ConfirmModal
				visible={openModal === "notice"}
				icon={Bell}
				title="Lembrete ativado!"
				message="Você será avisado antes de cada aula."
				primaryAction={{ label: "Entendi", onPress: closeModal }}
				onRequestClose={closeModal}
			/>
			<ConfirmModal
				visible={openModal === "delete"}
				icon={Trash}
				iconColor="destructive"
				title="Excluir esta atividade?"
				message="Essa ação não pode ser desfeita."
				primaryAction={{
					label: "Excluir",
					variant: "destructive",
					onPress: closeModal,
				}}
				secondaryAction={{ label: "Cancelar", onPress: closeModal }}
				onRequestClose={closeModal}
			/>
		</Screen>
	);
}
