import { render, screen } from "@testing-library/react-native";

import { PASSWORD_RULES } from "@/lib/password-rules";

import { PasswordRuleChecklist } from "./password-rule-checklist";

function ruleStates() {
	return PASSWORD_RULES.map(
		({ label }) =>
			screen.getByLabelText(new RegExp(`^${escapeRegExp(label)}: `)).props
				.accessibilityLabel,
	);
}

function escapeRegExp(text: string) {
	return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

describe("PasswordRuleChecklist", () => {
	it("shows every rule of the design, pending and said in words, for an empty password", async () => {
		await render(<PasswordRuleChecklist password="" />);

		for (const { label } of PASSWORD_RULES) {
			expect(screen.getByText(label)).toBeOnTheScreen();
		}
		expect(ruleStates()).toEqual(
			PASSWORD_RULES.map(({ label }) => `${label}: pendente`),
		);
	});

	it("marks only the rules the password meets", async () => {
		await render(<PasswordRuleChecklist password="senha1" />);

		expect(ruleStates()).toEqual([
			"Mínimo de 8 caracteres: pendente",
			"Uma letra maiúscula: pendente",
			"Uma letra minúscula: atendido",
			"Um número: atendido",
			"Um caractere especial (@, #, %, &, $): pendente",
		]);
	});

	it("marks every rule with a strong password", async () => {
		await render(<PasswordRuleChecklist password="Senha@123" />);

		expect(ruleStates()).toEqual(
			PASSWORD_RULES.map(({ label }) => `${label}: atendido`),
		);
	});
});
