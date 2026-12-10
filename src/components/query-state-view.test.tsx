import { fireEvent, render, screen } from "@testing-library/react-native";
import { Text } from "react-native";

import { OFFLINE_NOTICE_MESSAGE } from "@/components/ui/offline-notice";
import type { QueryScreenState } from "@/hooks/use-query-screen-state";

import { QueryStateView } from "./query-state-view";

const CONTENT = "Conteúdo da tela";
const ERROR_MESSAGE = "Tivemos um problema no servidor.";

async function renderWith(
	state: QueryScreenState,
	props: Partial<Parameters<typeof QueryStateView>[0]> = {},
) {
	await render(
		<QueryStateView state={state} {...props}>
			<Text>{CONTENT}</Text>
		</QueryStateView>,
	);
}

function errorState(overrides: Partial<QueryScreenState> = {}) {
	return {
		kind: "error",
		message: ERROR_MESSAGE,
		retry: jest.fn(),
		isRetrying: false,
		...overrides,
	} as Extract<QueryScreenState, { kind: "error" }>;
}

describe("QueryStateView", () => {
	it("announces the loading, with the screen label, instead of the content", async () => {
		await renderWith({ kind: "loading" }, { loadingLabel: "Carregando vídeo" });

		expect(
			screen.getByRole("progressbar", { name: "Carregando vídeo" }),
		).toBeOnTheScreen();
		expect(screen.queryByText(CONTENT)).toBeNull();
	});

	it("uses the generic loading label and skeletons by default", async () => {
		await renderWith({ kind: "loading" });

		expect(
			screen.getByRole("progressbar", { name: "Carregando" }),
		).toBeOnTheScreen();
	});

	it("draws the skeleton the screen gave it", async () => {
		await renderWith(
			{ kind: "loading" },
			{ skeleton: <Text>forma do conteúdo</Text> },
		);

		expect(screen.getByText("forma do conteúdo")).toBeOnTheScreen();
	});

	it("shows the error with a way to try again, instead of the content", async () => {
		const state = errorState();
		await renderWith(state);

		await fireEvent.press(
			screen.getByRole("button", { name: "Tentar novamente" }),
		);

		expect(screen.getByRole("alert")).toHaveTextContent(ERROR_MESSAGE);
		expect(state.retry).toHaveBeenCalledTimes(1);
		expect(screen.queryByText(CONTENT)).toBeNull();
	});

	it("blocks the retry button while the retry is in progress", async () => {
		await renderWith(errorState({ isRetrying: true }));

		const button = screen.getByRole("button", { name: "Tentar novamente" });

		expect(button).toBeDisabled();
		expect(button.props.accessibilityState).toMatchObject({ busy: true });
	});

	it("shows the content alone when it is fresh", async () => {
		await renderWith({ kind: "ready", isOffline: false });

		expect(screen.getByText(CONTENT)).toBeOnTheScreen();
		expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();
	});

	it("warns that cached content may be outdated when offline", async () => {
		await renderWith({ kind: "ready", isOffline: true });

		expect(screen.getByText(CONTENT)).toBeOnTheScreen();
		expect(screen.getByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeOnTheScreen();
	});

	it("leaves the offline warning to the screen when asked to", async () => {
		await renderWith(
			{ kind: "ready", isOffline: true },
			{ showOfflineNotice: false },
		);

		expect(screen.getByText(CONTENT)).toBeOnTheScreen();
		expect(screen.queryByLabelText(OFFLINE_NOTICE_MESSAGE)).toBeNull();
	});
});
