import Constants from "expo-constants";

import { appVersion, UNKNOWN_APP_VERSION } from "./app-version";

// No Jest, `expoConfig` é um getter não configurável: o módulo é trocado por um objeto simples,
// para cada teste escolher a configuração.
jest.mock("expo-constants", () => ({
	__esModule: true,
	default: { expoConfig: null },
}));

type ExpoConfig = NonNullable<typeof Constants.expoConfig>;

const BASE_CONFIG: ExpoConfig = { name: "iara-mobile", slug: "iara-mobile" };

function setExpoConfig(expoConfig: ExpoConfig | null) {
	Constants.expoConfig = expoConfig;
}

describe("appVersion", () => {
	it("reads the version from the Expo configuration", () => {
		setExpoConfig({ ...BASE_CONFIG, version: "1.2.3" });

		expect(appVersion()).toBe("1.2.3");
	});

	it("falls back to a text when the configuration has no version", () => {
		setExpoConfig(BASE_CONFIG);

		expect(appVersion()).toBe(UNKNOWN_APP_VERSION);
	});

	it("falls back to a text when the version is blank", () => {
		setExpoConfig({ ...BASE_CONFIG, version: "  " });

		expect(appVersion()).toBe(UNKNOWN_APP_VERSION);
	});

	it("falls back to a text when there is no Expo configuration", () => {
		setExpoConfig(null);

		expect(appVersion()).toBe(UNKNOWN_APP_VERSION);
	});
});
