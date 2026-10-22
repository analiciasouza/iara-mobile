import AlarmClock from "lucide-react-native/icons/alarm-clock";
import BellDot from "lucide-react-native/icons/bell-dot";
import CalendarClock from "lucide-react-native/icons/calendar-clock";
import Moon from "lucide-react-native/icons/moon";
import { useState } from "react";
import { Text, View } from "react-native";

import { CurvedHeader } from "@/components/curved-header";
import { ReminderBenefit } from "@/components/reminder-benefit";
import { Screen } from "@/components/screen";
import { Button } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { Colors, Sizes } from "@/constants/theme";
import { useGoBack } from "@/hooks/use-go-back";
import { requestPermissionAndRegister } from "@/push/register-device";
import { snoozeRemindersPrompt } from "@/push/reminders-prompt";

// Textos do PDF (p. 5).
const BENEFITS = [
	{
		icon: AlarmClock,
		title: "Lembretes pontuais",
		description:
			"Avisos calibrados para atividades com horário fixo de aplicação e correção.",
	},
	{
		// TODO: no design o ícone é um calendário com lápis, que o Lucide 1.53 não tem.
		icon: CalendarClock,
		title: "Avisos prévios de planejamento",
		description:
			"Antecipe planos de aula e submissões pendentes sem correria de última hora.",
	},
	{
		icon: Moon,
		title: "Respeito ao seu descanso",
		description:
			"Silêncio total garantido nos períodos livres, noites e fins de semana.",
	},
] as const;

// O PDF mostra "Planos de Aula" no cabeçalho desta tela, provável erro do design: a tela fica sem
// título, só com a seta (decisão da usuária em 22 de outubro de 2026, `TODO.md` 5.20).
export default function EnableRemindersScreen() {
	const goBack = useGoBack("/");
	const [isEnabling, setIsEnabling] = useState(false);

	// Concedida, negada ou com falha no registro, a tela volta ao Início: o design não tem outra.
	const allowNotifications = async () => {
		setIsEnabling(true);
		await requestPermissionAndRegister();
		goBack();
	};

	const remindLater = async () => {
		await snoozeRemindersPrompt();
		goBack();
	};

	return (
		<Screen header={<CurvedHeader onBackPress={goBack} />}>
			<View className="gap-four py-four">
				<View className="items-center gap-three">
					<View className="size-six items-center justify-center rounded-card bg-surface-teal">
						<BellDot size={Sizes.icon} color={Colors["primary-dark"]} />
					</View>
					<Text
						accessibilityRole="header"
						className="text-center font-sans-semibold text-primary-dark text-title"
					>
						Ative os lembretes de atividades do IARA
					</Text>
					<Text className="text-center font-sans text-label text-text-muted">
						O IARA avisa você no momento certo sobre tarefas pendentes, início
						de aulas e fechamento de notas, sem sobrecarregar seu dia.
					</Text>
				</View>
				<View accessibilityRole="list" className="gap-two">
					{BENEFITS.map((benefit) => (
						<ReminderBenefit
							key={benefit.title}
							icon={benefit.icon}
							title={benefit.title}
							description={benefit.description}
						/>
					))}
				</View>
				<View className="gap-two">
					{/* TODO: no design o botão tem o ícone de sino; o `Button` não tem ícone. */}
					<Button
						label="Permitir Notificações"
						onPress={allowNotifications}
						loading={isEnabling}
					/>
					<TextLink
						label="Agora Não (Lembrar mais tarde)"
						role="button"
						centered
						disabled={isEnabling}
						onPress={remindLater}
					/>
				</View>
			</View>
		</Screen>
	);
}
