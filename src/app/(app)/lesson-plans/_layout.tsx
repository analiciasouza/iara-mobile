import { Stack } from "expo-router";

// Cada aba tem a própria pilha: as telas de segundo nível entram nela, mantêm a aba ativa
// e não viram aba nova na barra.
export default function LessonPlansLayout() {
	return <Stack screenOptions={{ headerShown: false }} />;
}
