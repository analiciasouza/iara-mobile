import { Text, View } from "react-native";

import { Button } from "./button";

type EmptyStateAction = {
	label: string;
	onPress: () => void;
};

type EmptyStateProps = {
	message: string;
	action?: EmptyStateAction;
};

export function EmptyState({ message, action }: EmptyStateProps) {
	return (
		<View className="gap-three py-five">
			<Text className="text-center font-sans text-body text-text">
				{message}
			</Text>
			{action ? <Button label={action.label} onPress={action.onPress} /> : null}
		</View>
	);
}
