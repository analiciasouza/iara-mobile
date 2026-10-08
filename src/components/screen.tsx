import { BottomTabBarHeightContext } from "expo-router/tabs";
import { type ReactNode, useContext } from "react";
import { KeyboardAvoidingView, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type ScreenProps = {
	// O cabeçalho cobre a área segura superior; sem ele, a moldura reserva esse espaço.
	header?: ReactNode;
	// Desligar quando o conteúdo já rola sozinho (lista virtualizada): lista dentro de
	// `ScrollView` perde a virtualização.
	scrollable?: boolean;
	children: ReactNode;
};

export function Screen({ header, scrollable = true, children }: ScreenProps) {
	const { top: topInset, bottom: bottomInset } = useSafeAreaInsets();
	// A barra de abas ocupa espaço no layout, abaixo da tela, e já reserva a área segura
	// inferior. Só fora das abas a moldura precisa reservá-la.
	const isAboveTabBar = useContext(BottomTabBarHeightContext) !== undefined;

	const paddingTop = header ? 0 : topInset;
	const paddingBottom = isAboveTabBar ? 0 : bottomInset;

	const content = (
		<View className="flex-1 px-five" style={{ paddingBottom }}>
			{children}
		</View>
	);

	return (
		<View className="flex-1 bg-background" style={{ paddingTop }}>
			{header}
			<KeyboardAvoidingView behavior="padding" className="flex-1">
				{scrollable ? (
					<ScrollView
						className="flex-1"
						contentContainerClassName="grow"
						// Sem isto, o primeiro toque no botão de envio só fecha o teclado.
						keyboardShouldPersistTaps="handled"
					>
						{content}
					</ScrollView>
				) : (
					content
				)}
			</KeyboardAvoidingView>
		</View>
	);
}
