import { refreshTokenPair } from "@/api/auth";
import { ApiError, bindApiAuth } from "@/api/client";
import { clearPersistedCache } from "@/lib/query-client";

import { clearPushDeviceId } from "./push-device-storage";
import { clearTokenPair, readTokenPair, saveTokenPair } from "./token-storage";

// A renovação em andamento. Enquanto ela existe, todo 401 novo espera por ela em vez de pedir
// outra: o backend rotaciona o refresh, e um segundo pedido com o mesmo token seria recusado e
// derrubaria a sessão sem motivo.
let refreshInFlight: Promise<boolean> | null = null;

/**
 * Apaga do aparelho tudo o que é da sessão: os tokens, o id do registro de push e o cache de
 * queries do usuário.
 */
export async function discardLocalSession(): Promise<void> {
	await clearTokenPair();
	await clearPushDeviceId();
	await clearPersistedCache();
}

function isRefreshRefused(error: unknown): boolean {
	return error instanceof ApiError && error.code === "UNAUTHENTICATED";
}

async function renewTokenPair(onSessionExpired: () => void): Promise<boolean> {
	try {
		const stored = await readTokenPair();
		if (!stored) {
			return false;
		}
		await saveTokenPair(await refreshTokenPair(stored.refresh));
		return true;
	} catch (error) {
		// Só a recusa do backend encerra a sessão. Falha de rede ou erro do servidor durante a
		// renovação não desloga ninguém: o refresh gravado continua valendo para a próxima tentativa.
		if (isRefreshRefused(error)) {
			await discardLocalSession();
			onSessionExpired();
		}
		return false;
	}
}

function refreshOnce(onSessionExpired: () => void): Promise<boolean> {
	refreshInFlight ??= renewTokenPair(onSessionExpired).finally(() => {
		refreshInFlight = null;
	});
	return refreshInFlight;
}

async function currentAccessToken(): Promise<string | null> {
	// Requisição que nasce durante a renovação espera o par novo, em vez de sair com o access
	// vencido e tomar um 401 certo.
	await refreshInFlight;
	const stored = await readTokenPair();
	return stored?.access ?? null;
}

/**
 * Liga o `client.ts` à sessão gravada no aparelho. `onSessionExpired` é chamado quando o backend
 * recusa o refresh, depois de os tokens e o cache já terem sido apagados.
 * Devolve a função que desfaz a ligação.
 */
export function bindSessionToApi(onSessionExpired: () => void): () => void {
	return bindApiAuth({
		getAccessToken: currentAccessToken,
		onUnauthorized: () => refreshOnce(onSessionExpired),
	});
}
