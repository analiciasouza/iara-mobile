import * as SecureStore from "expo-secure-store";

import type { TokenPair } from "@/api/auth";

// O SecureStore só aceita letras, números, ".", "-" e "_" na chave.
const ACCESS_TOKEN_KEY = "iara.access-token";
const REFRESH_TOKEN_KEY = "iara.refresh-token";

/** Par gravado no aparelho, ou `null` sem sessão. Meio par não serve: conta como sem sessão. */
export async function readTokenPair(): Promise<TokenPair | null> {
	const [access, refresh] = await Promise.all([
		SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
		SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
	]);
	if (!access || !refresh) {
		return null;
	}
	return { access, refresh };
}

export async function saveTokenPair({
	access,
	refresh,
}: TokenPair): Promise<void> {
	await Promise.all([
		SecureStore.setItemAsync(ACCESS_TOKEN_KEY, access),
		SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh),
	]);
}

export async function clearTokenPair(): Promise<void> {
	await Promise.all([
		SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
		SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
	]);
}
