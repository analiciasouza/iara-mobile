import { Stack } from "expo-router";

// Quem abre "Ativar lembretes" direto por um link recebe o Início por baixo dela na pilha: o
// voltar cai no Início, e não fora da aba.
export const unstable_settings = {
	initialRouteName: "index",
};

// Cada aba tem a própria pilha: as telas de segundo nível entram nela, mantêm a aba ativa
// e não viram aba nova na barra.
export default function HomeLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}
