import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
	act,
	cleanup,
	renderHook,
	waitFor,
} from "@testing-library/react-native";
import type { ReactNode } from "react";

import {
	SIMULATED_RESPONSE_DELAY_MS,
	useRequestPasswordResetLink,
	useResendPasswordResetLink,
	useSetNewPassword,
} from "./password-recovery";

const EMAIL = "ana@escola.br";
const ONE_MILLISECOND = 1;
const fetchSpy = jest.fn();
const queryClient = new QueryClient();

function renderWithQueryClient<Result>(useHook: () => Result) {
	const wrapper = ({ children }: { children: ReactNode }) => (
		<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
	);
	return renderHook(useHook, { wrapper });
}

// O relógio é falso: a resposta simulada só chega quando o teste avança o tempo.
async function advanceTime(milliseconds: number) {
	await act(async () => {
		await jest.advanceTimersByTimeAsync(milliseconds);
	});
}

type StartedMutation = {
	state: () => { isPending: boolean; isSuccess: boolean };
	start: () => Promise<void>;
};

// Cada hook tem as variáveis do seu próprio pedido: quem as conhece é a função de cada linha.
function mutationOf<Variables>(
	useHook: () => {
		isPending: boolean;
		isSuccess: boolean;
		mutate: (variables: Variables) => void;
	},
	variables: Variables,
) {
	return async (): Promise<StartedMutation> => {
		const { result } = await renderWithQueryClient(useHook);
		return {
			state: () => ({
				isPending: result.current.isPending,
				isSuccess: result.current.isSuccess,
			}),
			start: async () => {
				await act(async () => {
					result.current.mutate(variables);
				});
			},
		};
	};
}

const HOOKS = [
	{
		action: "asking for the reset link",
		render: mutationOf(useRequestPasswordResetLink, { email: EMAIL }),
	},
	{
		action: "sending the link again",
		render: mutationOf(useResendPasswordResetLink, { email: EMAIL }),
	},
	{
		action: "setting the new password",
		render: mutationOf(useSetNewPassword, { password: "Senha@123" }),
	},
];

describe("password recovery (mock)", () => {
	beforeEach(() => {
		jest.useFakeTimers();
		fetchSpy.mockReset();
		globalThis.fetch = fetchSpy;
	});

	afterEach(async () => {
		await cleanup();
		queryClient.clear();
		jest.useRealTimers();
	});

	describe.each(HOOKS)("$action", ({ render }) => {
		it("starts idle, like a mutation that was never sent", async () => {
			const mutation = await render();

			expect(mutation.state()).toEqual({ isPending: false, isSuccess: false });
		});

		it("stays pending until the simulated response time has passed", async () => {
			const mutation = await render();

			await mutation.start();
			await advanceTime(SIMULATED_RESPONSE_DELAY_MS - ONE_MILLISECOND);

			expect(mutation.state()).toEqual({ isPending: true, isSuccess: false });
		});

		it("succeeds once the simulated response time has passed", async () => {
			const mutation = await render();
			const startedAt = jest.now();

			await mutation.start();
			await waitFor(() =>
				expect(mutation.state()).toEqual({ isPending: false, isSuccess: true }),
			);

			expect(jest.now() - startedAt).toBeGreaterThanOrEqual(
				SIMULATED_RESPONSE_DELAY_MS,
			);
		});

		it("never calls the network", async () => {
			const mutation = await render();

			await mutation.start();
			await waitFor(() => expect(mutation.state().isSuccess).toBe(true));

			expect(fetchSpy).not.toHaveBeenCalled();
		});
	});
});
