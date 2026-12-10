import { Text, View } from "react-native";

import { CurvedHeader } from "@/components/curved-header";
import { Screen } from "@/components/screen";
import { CREDIT_GROUPS } from "@/constants/about-credits";
import { useGoBack } from "@/hooks/use-go-back";

const SCREEN_TITLE = "Sobre o Aplicativo";

// TODO: o design mostra o logotipo do CESMAC, e o arquivo de imagem não está no projeto: o nome da
// instituição aparece em texto até o logotipo ser entregue.
const DEVELOPED_BY = "CESMAC/CITEC";

function GroupTitle({ title }: { title: string }) {
	return (
		<Text
			accessibilityRole="header"
			className="font-sans-semibold text-label text-text"
		>
			{title}
		</Text>
	);
}

export default function AboutScreen() {
	const goBack = useGoBack("/profile");

	return (
		<Screen header={<CurvedHeader title={SCREEN_TITLE} onBackPress={goBack} />}>
			<View className="gap-four py-four">
				<View className="gap-two">
					<GroupTitle title="Desenvolvido por:" />
					<Text className="font-sans-bold text-primary-dark text-title">
						{DEVELOPED_BY}
					</Text>
				</View>
				{CREDIT_GROUPS.map(({ title, names }) => (
					<View key={title} className="gap-one">
						<GroupTitle title={title} />
						{names.map((name) => (
							<Text
								key={name}
								className="pl-three font-sans text-input text-text"
							>
								{name}
							</Text>
						))}
					</View>
				))}
			</View>
		</Screen>
	);
}
