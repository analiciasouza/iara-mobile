import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ComponentShowcase } from "./component-showcase";
import { OFFLINE_NOTICE_MESSAGE } from "./ui/offline-notice";

const DEVICE_METRICS = {
	frame: { x: 0, y: 0, width: 390, height: 844 },
	insets: { top: 47, left: 0, right: 0, bottom: 34 },
};
const MODAL_HOST = "Modal";
const SECTION_TITLES = [
	"Botões",
	"Campos de formulário",
	"Campos de autenticação",
	"Chips",
	"Botões de ícone",
	"Modais",
	"Estado vazio",
	"Carregando",
	"Erro",
	"Sem conexão",
];
const NOTICE_TITLE = "Lembrete ativado!";
const DELETE_TITLE = "Excluir esta atividade?";
const SHORT_DATE = /^\d{2}\/\d{2}\/\d{4}$/;
const SHORT_TIME = /^\d{2}:\d{2}$/;

type HostElement = ReturnType<typeof screen.getByRole>;

type ShowcaseProps = Partial<Parameters<typeof ComponentShowcase>[0]>;

function renderShowcase(
	onBackPress: () => void = jest.fn(),
	{ onSignOutPress = jest.fn(), isSigningOut }: ShowcaseProps = {},
) {
	return render(
		<SafeAreaProvider initialMetrics={DEVICE_METRICS}>
			<ComponentShowcase
				onBackPress={onBackPress}
				onSignOutPress={onSignOutPress}
				isSigningOut={isSigningOut}
			/>
		</SafeAreaProvider>,
	);
}

function button(name: string) {
	return screen.getByRole("button", { name });
}

function classesOf(element: HostElement) {
	return String(element.props.className).split(" ");
}

function ancestorsOf(element: HostElement) {
	const ancestors: HostElement[] = [];
	for (let node = element.parent; node; node = node.parent) {
		ancestors.push(node);
	}
	return ancestors;
}

function modalAround(element: HostElement) {
	const modal = ancestorsOf(element).find(({ type }) => type === MODAL_HOST);
	if (!modal) {
		throw new Error("The element is not inside a modal");
	}
	return modal;
}

// "Cancelar" também é o rótulo do botão neutro da seção de botões: o do modal é o que está
// dentro dele.
function modalButton(name: string) {
	const buttonInModal = screen
		.getAllByRole("button", { name })
		.find((candidate) =>
			ancestorsOf(candidate).some(({ type }) => type === MODAL_HOST),
		);
	if (!buttonInModal) {
		throw new Error(`No open modal has the ${name} button`);
	}
	return buttonInModal;
}

// A pílula colorida é a caixa em volta do texto do chip.
function chipPill(label: string) {
	const [pill] = ancestorsOf(screen.getByText(label));
	return pill;
}

function selectedFilters() {
	return screen
		.getAllByRole("button", { selected: true })
		.map((chip) => chip.props.accessibilityLabel);
}

function openModalTitles() {
	return [NOTICE_TITLE, DELETE_TITLE].filter(
		(title) => screen.queryByRole("header", { name: title }) !== null,
	);
}

describe("ComponentShowcase", () => {
	afterEach(async () => {
		await act(async () => onlineManager.setOnline(true));
	});

	describe("frame", () => {
		it("is titled Componentes in the curved header", async () => {
			await renderShowcase();

			expect(
				screen.getByRole("header", { name: "Componentes" }),
			).toBeOnTheScreen();
		});

		it("shows the back arrow and hands its press to the screen", async () => {
			const onBackPress = jest.fn();
			await renderShowcase(onBackPress);

			await fireEvent.press(button("Voltar"));

			expect(onBackPress).toHaveBeenCalledTimes(1);
		});

		it.each(SECTION_TITLES)("has the %s section", async (title) => {
			await renderShowcase();

			expect(screen.getByRole("header", { name: title })).toBeOnTheScreen();
		});
	});

	describe("sign out (provisional)", () => {
		it("calls the sign out action when Sair is pressed", async () => {
			const onSignOutPress = jest.fn();
			await renderShowcase(jest.fn(), { onSignOutPress });

			await fireEvent.press(button("Sair"));

			expect(onSignOutPress).toHaveBeenCalledTimes(1);
		});

		it("accepts the press on Sair unless the sign out is in progress", async () => {
			await renderShowcase();

			expect(button("Sair")).toBeEnabled();
		});

		it("blocks Sair and shows progress while the sign out is in progress", async () => {
			const onSignOutPress = jest.fn();
			await renderShowcase(jest.fn(), { onSignOutPress, isSigningOut: true });

			await fireEvent.press(button("Sair"));

			expect(button("Sair")).toBeDisabled();
			expect(button("Sair").props.accessibilityState).toMatchObject({
				busy: true,
			});
			expect(onSignOutPress).not.toHaveBeenCalled();
		});
	});

	describe("buttons", () => {
		it.each([
			{ label: "Criar aula", variantClass: "bg-primary" },
			{ label: "Ver detalhes", variantClass: "border-primary" },
			{ label: "Ok, Cancelar aula.", variantClass: "bg-destructive" },
			{ label: "Sair", variantClass: "border-destructive" },
			{ label: "Cancelar", variantClass: "bg-neutral" },
		])(
			"shows the $label button in its variant",
			async ({ label, variantClass }) => {
				await renderShowcase();

				expect(classesOf(button(label))).toContain(variantClass);
			},
		);

		it("shows the text variant with no fill and no outline", async () => {
			await renderShowcase();

			const variantClasses = classesOf(button("Esqueceu a senha?")).filter(
				(className) =>
					className.startsWith("bg-") || className.startsWith("border"),
			);

			expect(variantClasses).toEqual([]);
		});

		it("shows a disabled button and a loading one", async () => {
			await renderShowcase();

			expect(button("Desabilitado")).toBeDisabled();
			expect(button("Desabilitado")).not.toBeBusy();
			expect(button("Carregando")).toBeBusy();
		});
	});

	describe("form fields", () => {
		it("shows the outlined fields inside a form-surface card", async () => {
			await renderShowcase();

			const field = screen.getByLabelText("Nome da disciplina, obrigatório");
			const fieldBox = field.parent as HostElement;
			const formBlock = fieldBox.parent?.parent as HostElement;

			expect(classesOf(fieldBox)).toContain("border-border");
			expect(classesOf(formBlock)).toEqual(
				expect.arrayContaining(["bg-surface-form", "rounded-card"]),
			);
		});

		it.each([
			{ name: "Nome da disciplina, obrigatório", text: "História" },
			{ name: "Descrição, opcional", text: "Aula sobre a Guerra Fria" },
			{ name: "Tema da aula, obrigatório", text: "Guerra Fria" },
			{ name: "E-mail", text: "ana@escola.com" },
			{ name: "Senha", text: "segredo123" },
		])("keeps what is typed in $name", async ({ name, text }) => {
			await renderShowcase();

			await fireEvent.changeText(screen.getByLabelText(name), text);

			expect(screen.getByLabelText(name)).toHaveDisplayValue(text);
		});

		it("marks the required and the optional examples in the visible label", async () => {
			await renderShowcase();

			expect(screen.getByText("Nome da disciplina *")).toBeOnTheScreen();
			expect(screen.getByText("Descrição (opcional)")).toBeOnTheScreen();
		});

		it("shows an example of field error, read with the field", async () => {
			await renderShowcase();

			expect(screen.getByText("Informe o tema da aula")).toBeOnTheScreen();
			expect(screen.getByLabelText("Tema da aula, obrigatório")).toHaveProp(
				"accessibilityHint",
				"Informe o tema da aula",
			);
		});

		it("shows the authentication fields in the filled variant", async () => {
			await renderShowcase();

			const fieldBox = screen.getByLabelText("E-mail").parent as HostElement;

			expect(classesOf(fieldBox)).toContain("bg-surface-input");
			expect(classesOf(fieldBox)).not.toContain("border");
		});

		it("hides the password until the eye is pressed", async () => {
			await renderShowcase();
			expect(screen.getByLabelText("Senha")).toHaveProp(
				"secureTextEntry",
				true,
			);

			await fireEvent.press(button("Mostrar senha"));

			expect(screen.getByLabelText("Senha")).toHaveProp(
				"secureTextEntry",
				false,
			);
			expect(button("Ocultar senha")).toBeOnTheScreen();
		});

		it("starts with no class chosen and keeps the one picked from the list", async () => {
			await renderShowcase();
			const classField = () =>
				screen.getByRole("combobox", {
					name: "Turma, obrigatório",
					includeHiddenElements: true,
				});
			expect(classField()).toHaveAccessibilityValue({ text: "Selecionar" });

			await fireEvent.press(classField());
			await fireEvent.press(screen.getByRole("radio", { name: "7º ano B" }));

			expect(classField()).toHaveAccessibilityValue({ text: "7º ano B" });
			expect(screen.queryByRole("radio")).not.toBeOnTheScreen();
		});

		it.each([
			{
				label: "Data",
				name: "Data, obrigatório",
				placeholder: "dd/mm/aaaa",
				format: SHORT_DATE,
			},
			{
				label: "Horário",
				name: "Horário, obrigatório",
				placeholder: "--:--",
				format: SHORT_TIME,
			},
		])(
			"opens the $label picker and keeps the confirmed value",
			async ({ label, name, placeholder, format }) => {
				await renderShowcase();
				const pickerField = () =>
					screen.getByRole("button", { name, includeHiddenElements: true });
				expect(pickerField()).toHaveAccessibilityValue({ text: placeholder });

				await fireEvent.press(pickerField());
				expect(screen.getByRole("header", { name: label })).toBeOnTheScreen();
				await fireEvent.press(button("Confirmar"));

				expect(pickerField().props.accessibilityValue.text).toMatch(format);
				expect(
					screen.queryByRole("header", { name: label }),
				).not.toBeOnTheScreen();
			},
		);
	});

	describe("chips", () => {
		it("starts with the first filter selected", async () => {
			await renderShowcase();

			expect(selectedFilters()).toEqual(["Todas"]);
		});

		it("selects the pressed filter and releases the previous one", async () => {
			await renderShowcase();

			await fireEvent.press(button("Esta semana"));

			expect(selectedFilters()).toEqual(["Esta semana"]);
			expect(classesOf(chipPill("Esta semana"))).toContain("bg-accent");
			expect(classesOf(chipPill("Todas"))).toContain("bg-chip-neutral");
		});

		it.each([
			{ label: "Concluído", toneClass: "bg-status-success" },
			{ label: "Em andamento", toneClass: "bg-status-warning" },
			{ label: "Cancelada", toneClass: "bg-status-error" },
			{ label: "Mindfulness", toneClass: "bg-chip-tag" },
		])("shows the $label chip in its color", async ({ label, toneClass }) => {
			await renderShowcase();

			expect(classesOf(chipPill(label))).toContain(toneClass);
		});
	});

	describe("icon buttons", () => {
		it("shows icon buttons named for the screen reader, one of them disabled", async () => {
			await renderShowcase();

			expect(button("Editar")).toBeEnabled();
			expect(button("Excluir item")).toBeEnabled();
			expect(button("Notificações")).toBeDisabled();
		});
	});

	describe("modals", () => {
		it("starts with no modal open", async () => {
			await renderShowcase();

			expect(openModalTitles()).toEqual([]);
		});

		it("opens the notice modal and closes it by its single action", async () => {
			await renderShowcase();

			await fireEvent.press(button("Abrir modal de aviso"));
			expect(openModalTitles()).toEqual([NOTICE_TITLE]);
			expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();

			await fireEvent.press(button("Entendi"));
			expect(openModalTitles()).toEqual([]);
		});

		it("opens the delete modal with a neutral cancel and a destructive confirm", async () => {
			await renderShowcase();

			await fireEvent.press(button("Abrir modal de exclusão"));

			expect(openModalTitles()).toEqual([DELETE_TITLE]);
			expect(classesOf(button("Excluir"))).toContain("bg-destructive");
			expect(classesOf(modalButton("Cancelar"))).toContain("bg-neutral");
		});

		it.each(["Cancelar", "Excluir"])(
			"closes the delete modal by its %s action",
			async (action) => {
				await renderShowcase();
				await fireEvent.press(button("Abrir modal de exclusão"));

				await fireEvent.press(modalButton(action));

				expect(openModalTitles()).toEqual([]);
			},
		);

		it.each([
			{ opener: "Abrir modal de aviso", title: NOTICE_TITLE },
			{ opener: "Abrir modal de exclusão", title: DELETE_TITLE },
		])(
			"closes the $title modal by the system back button",
			async ({ opener, title }) => {
				await renderShowcase();
				await fireEvent.press(button(opener));

				await fireEvent(
					modalAround(screen.getByRole("header", { name: title })),
					"requestClose",
				);

				expect(openModalTitles()).toEqual([]);
			},
		);
	});

	describe("screen states", () => {
		it("shows the empty state with its action", async () => {
			await renderShowcase();

			expect(screen.getByText("Nenhuma aula esta semana")).toBeOnTheScreen();
			expect(button("Cadastrar aula")).toBeEnabled();
		});

		it("shows the loading state with generic and with custom skeletons", async () => {
			await renderShowcase();

			expect(
				screen.getByRole("progressbar", { name: "Carregando aulas" }).children,
			).toHaveLength(3);
			expect(
				screen.getByRole("progressbar", { name: "Carregando detalhes" })
					.children,
			).toHaveLength(2);
		});

		it("shows the error state with the action to try again", async () => {
			await renderShowcase();

			expect(
				screen.getByText(
					"Não foi possível carregar as aulas. Verifique sua conexão e tente novamente.",
				),
			).toBeOnTheScreen();
			expect(button("Tentar novamente")).toBeEnabled();
		});

		it("shows the offline notice whatever the network of the device", async () => {
			await renderShowcase();

			expect(
				screen.getByRole("alert", { name: OFFLINE_NOTICE_MESSAGE }),
			).toBeOnTheScreen();
		});

		it("tells the real network state of the device and follows it", async () => {
			await renderShowcase();
			expect(
				screen.getByText("Rede deste aparelho agora: conectado."),
			).toBeOnTheScreen();

			await act(async () => onlineManager.setOnline(false));

			expect(
				screen.getByText("Rede deste aparelho agora: sem conexão."),
			).toBeOnTheScreen();
		});

		it("opens no modal and keeps the screen when a sample control is pressed", async () => {
			await renderShowcase();

			await fireEvent.press(button("Tentar novamente"));
			await fireEvent.press(button("Cadastrar aula"));

			expect(openModalTitles()).toEqual([]);
			expect(
				screen.getByRole("header", { name: "Componentes" }),
			).toBeOnTheScreen();
		});
	});
});
