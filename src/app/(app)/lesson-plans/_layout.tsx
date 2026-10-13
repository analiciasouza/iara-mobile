import { Stack } from "expo-router";

// Quem abre uma tela de segundo nível direto por um link recebe a lista por baixo dela na
// pilha: o voltar cai em Planos de Aula, e não fora da aba.
export const unstable_settings = {
	initialRouteName: "index",
};

// Cada aba tem a própria pilha: as telas de segundo nível entram nela, mantêm a aba ativa
// e não viram aba nova na barra.
export default function LessonPlansLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}
