import Circle from "lucide-react-native/icons/circle";
import CircleCheck from "lucide-react-native/icons/circle-check";
import { Text, View } from "react-native";

import { Colors, TextStyles } from "@/constants/theme";
import { PASSWORD_RULES } from "@/lib/password-rules";

type PasswordRuleChecklistProps = {
	// Senha digitada até agora: cada requisito é marcado enquanto a pessoa digita.
	password: string;
};

const RULE_ICON_SIZE = TextStyles.caption.lineHeight;

/**
 * Requisitos da senha nova, como na tela "Nova senha" do design. Só dá retorno rápido: quem
 * valida a política de verdade é o backend.
 */
export function PasswordRuleChecklist({
	password,
}: PasswordRuleChecklistProps) {
	return (
		<View className="gap-one">
			{PASSWORD_RULES.map((rule) => {
				const isMet = rule.isMet(password);
				const RuleIcon = isMet ? CircleCheck : Circle;
				return (
					<View
						key={rule.id}
						accessible
						// A situação vai no texto lido, não só no ícone.
						accessibilityLabel={`${rule.label}: ${isMet ? "atendido" : "pendente"}`}
						className="flex-row items-center gap-two"
					>
						<RuleIcon size={RULE_ICON_SIZE} color={Colors.link} />
						<Text className="font-sans text-caption text-text">
							{rule.label}
						</Text>
					</View>
				);
			})}
		</View>
	);
}
