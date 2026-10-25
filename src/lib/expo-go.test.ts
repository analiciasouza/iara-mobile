import Constants, { ExecutionEnvironment } from "expo-constants";

import { isRunningInExpoGo } from "./expo-go";

// No Jest, as propriedades do `expo-constants` são getters não configuráveis: o módulo é trocado
// por um objeto simples, para cada teste escolher o ambiente.
jest.mock("expo-constants", () => ({
	__esModule: true,
	ExecutionEnvironment:
		jest.requireActual("expo-constants").ExecutionEnvironment,
	default: { executionEnvironment: undefined },
}));

describe("isRunningInExpoGo", () => {
	it("recognizes the Expo Go app", () => {
		Constants.executionEnvironment = ExecutionEnvironment.StoreClient;

		expect(isRunningInExpoGo()).toBe(true);
	});

	it.each([ExecutionEnvironment.Bare, ExecutionEnvironment.Standalone])(
		"is false in a build of the app itself (%s)",
		(environment) => {
			Constants.executionEnvironment = environment;

			expect(isRunningInExpoGo()).toBe(false);
		},
	);
});
