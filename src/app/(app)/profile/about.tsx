import { Text, View } from "react-native";

import { CurvedHeader } from "@/components/curved-header";
import { Screen } from "@/components/screen";
import { useGoBack } from "@/hooks/use-go-back";
import { MOCKED_CREDIT_GROUPS } from "@/mocks/about";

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
				{MOCKED_CREDIT_GROUPS.map(({ title, names }) => (
					<View key={title} className="gap-one">
						<GroupTitle title={title} />
						{names.map((name, position) => (
							// Os nomes provisórios se repetem: a posição é o que distingue cada linha.
							<Text
								// biome-ignore lint/suspicious/noArrayIndexKey: lista estática, sem reordenação, com nomes repetidos.
								key={position}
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
