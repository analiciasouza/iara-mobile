import { Text, View } from "react-native";

type ChatBubbleProps = {
	message: string;
};

const SPEAKER = "IARA";

/** Balão com uma fala da IARA na conversa de "Criar Plano com IARA". */
export function ChatBubble({ message }: ChatBubbleProps) {
	return (
		<View
			accessible
			// Na tela a cor do balão diz quem fala; para o leitor de tela, quem diz é o nome.
			accessibilityLabel={`${SPEAKER}: ${message}`}
			className="self-stretch rounded-card bg-bubble p-three"
		>
			<Text className="font-sans text-input text-on-primary">{message}</Text>
		</View>
	);
}
