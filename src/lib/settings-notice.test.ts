import { settingsNoticeMessage } from "./settings-notice";

describe("settingsNoticeMessage", () => {
	it("says the password was changed", () => {
		expect(settingsNoticeMessage("password-changed")).toBe("Senha alterada.");
	});

	it("says the details were updated", () => {
		expect(settingsNoticeMessage("details-updated")).toBe(
			"Seus dados foram atualizados.",
		);
	});

	it("shows nothing without a notice", () => {
		expect(settingsNoticeMessage(undefined)).toBeNull();
	});

	it("shows nothing for a notice the screen does not know", () => {
		expect(settingsNoticeMessage("toString")).toBeNull();
		expect(settingsNoticeMessage("anything")).toBeNull();
	});
});
