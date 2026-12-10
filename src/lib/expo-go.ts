import Constants, { ExecutionEnvironment } from "expo-constants";

/** Se o app está rodando dentro do Expo Go, e não num build próprio (development build ou APK). */
export function isRunningInExpoGo(): boolean {
	return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}
