import { Text, View } from "react-native";

type PlaceholderScreenProps = {
	title: string;
};

// Ocupa o lugar das telas do design enquanto elas não são implementadas.
export function PlaceholderScreen({ title }: PlaceholderScreenProps) {
	return (
		<View className="flex-1 items-center justify-center gap-two bg-background p-four">
			<Text
				accessibilityRole="header"
				className="font-sans-semibold text-xl text-primary-dark"
			>
				{title}
			</Text>
			<Text className="font-sans text-base text-text">Tela em construção.</Text>
		</View>
	);
}
