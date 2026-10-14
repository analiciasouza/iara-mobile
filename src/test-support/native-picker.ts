// Apoio de teste: nenhum arquivo do app importa este módulo, e ele não entra no bundle.
// Dirige o seletor nativo de data e hora do iOS (a plataforma padrão do Jest), que o app abre
// em um cartão com "Confirmar" e "Cancelar".
import { fireEvent, screen } from "@testing-library/react-native";

const NATIVE_PICKER_HOST = "RNDateTimePicker";

type HostElement = ReturnType<typeof screen.getByRole>;

function descendantsOf(element: HostElement): HostElement[] {
	return element.children.flatMap((child) =>
		typeof child === "string" ? [] : [child, ...descendantsOf(child)],
	);
}

function openPickers(): HostElement[] {
	// Uma tela que não desenha nada não tem raiz.
	const root = screen.root;
	return root
		? descendantsOf(root).filter(({ type }) => type === NATIVE_PICKER_HOST)
		: [];
}

export function isNativePickerOpen(): boolean {
	return openPickers().length > 0;
}

/** O seletor aberto na tela; falha se não houver exatamente um. */
export function nativePicker(): HostElement {
	const pickers = openPickers();
	if (pickers.length !== 1) {
		throw new Error(
			`Expected one native picker on the screen, found ${pickers.length}`,
		);
	}
	return pickers[0];
}

/** Gira a roda do seletor aberto até a data, sem confirmar. */
export function spinPickerTo(localDate: Date) {
	return fireEvent(nativePicker(), "change", {
		nativeEvent: { timestamp: localDate.getTime(), utcOffset: 0 },
	});
}

/** Escolhe a data no seletor aberto e confirma, como quem gira a roda e toca em "Confirmar". */
export async function pickInNativePicker(localDate: Date): Promise<void> {
	await spinPickerTo(localDate);
	await fireEvent.press(screen.getByRole("button", { name: "Confirmar" }));
}
