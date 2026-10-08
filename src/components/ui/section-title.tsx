import { Text } from "react-native";

type SectionTitleProps = {
	title: string;
};

export function SectionTitle({ title }: SectionTitleProps) {
	return (
		<Text
			accessibilityRole="header"
			className="font-sans-semibold text-text text-title"
		>
			{title}
		</Text>
	);
}
