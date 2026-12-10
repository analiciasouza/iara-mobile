import * as SecureStore from "expo-secure-store";

// O id do registro de push pertence à sessão: só com ele o logout consegue remover o aparelho no
// backend. Fica no SecureStore, ao lado dos tokens, para nascer e morrer com eles
// (`discardLocalSession`), longe do armazenamento comum, que guarda o cache de queries.
const PUSH_DEVICE_ID_KEY = "iara.push-device-id";

export async function readPushDeviceId(): Promise<string | null> {
	return SecureStore.getItemAsync(PUSH_DEVICE_ID_KEY);
}

export async function savePushDeviceId(id: string): Promise<void> {
	await SecureStore.setItemAsync(PUSH_DEVICE_ID_KEY, id);
}

export async function clearPushDeviceId(): Promise<void> {
	await SecureStore.deleteItemAsync(PUSH_DEVICE_ID_KEY);
}
