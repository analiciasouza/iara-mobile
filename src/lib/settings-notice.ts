// Aviso de sucesso que Configurações mostra quando uma das telas dela termina e volta para lá.
// Vai como parâmetro da rota, como o "Senha alterada" do login.

export const SETTINGS_NOTICE_PARAM = "notice";

export type SettingsNotice = "password-changed" | "details-updated";

const MESSAGE_BY_NOTICE: Record<SettingsNotice, string> = {
	"password-changed": "Senha alterada.",
	"details-updated": "Seus dados foram atualizados.",
};

function isSettingsNotice(value: string): value is SettingsNotice {
	return Object.hasOwn(MESSAGE_BY_NOTICE, value);
}

/** Texto do aviso, ou `null` sem aviso ou com um valor que a tela não conhece. */
export function settingsNoticeMessage(
	notice: string | undefined,
): string | null {
	if (notice === undefined || !isSettingsNotice(notice)) {
		return null;
	}
	return MESSAGE_BY_NOTICE[notice];
}
