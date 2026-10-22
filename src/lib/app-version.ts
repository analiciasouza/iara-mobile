import Constants from "expo-constants";

export const UNKNOWN_APP_VERSION = "Não informada";

/** Versão do app, lida da configuração do Expo (`version` do `app.json`), e não de texto fixo. */
export function appVersion(): string {
	return Constants.expoConfig?.version?.trim() || UNKNOWN_APP_VERSION;
}
