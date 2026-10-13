import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import {
	focusManager,
	onlineManager,
	QueryClient,
} from "@tanstack/react-query";
import type { PersistQueryClientProviderProps } from "@tanstack/react-query-persist-client";
import { AppState } from "react-native";

import { ApiError, type ApiErrorCode } from "@/api/client";

const ONE_MINUTE_MS = 60 * 1000;
const ONE_DAY_MS = 24 * 60 * ONE_MINUTE_MS;
const DAYS_IN_A_WEEK = 7;

// Dentro deste prazo, voltar a uma tela (ou a uma semana já vista na agenda) usa o cache sem nova requisição.
export const QUERY_STALE_TIME_MS = ONE_MINUTE_MS;

// A agenda da semana precisa abrir sem rede: o cache gravado vale por uma semana.
export const PERSISTED_CACHE_MAX_AGE_MS = DAYS_IN_A_WEEK * ONE_DAY_MS;

// Não pode ser menor que o prazo do cache gravado: a query sem tela aberta seria descartada da memória,
// e do armazenamento junto, antes de o prazo acabar.
export const QUERY_GC_TIME_MS = PERSISTED_CACHE_MAX_AGE_MS;

export const MAX_QUERY_RETRIES = 2;

const PERSISTED_CACHE_KEY = "iara-query-cache";

// Repetir só ajuda quando a falha pode ser passageira. Erro que o backend devolveu de propósito
// (validação, permissão, não encontrado, limite diário) volta igual na segunda tentativa.
const RETRYABLE_ERROR_CODES: readonly ApiErrorCode[] = [
	"NETWORK_UNAVAILABLE",
	"INTERNAL_ERROR",
];

function shouldRetryQuery(failureCount: number, error: Error): boolean {
	const isTransient =
		error instanceof ApiError && RETRYABLE_ERROR_CODES.includes(error.code);
	return isTransient && failureCount < MAX_QUERY_RETRIES;
}

// No React Native o TanStack Query não sabe sozinho se há rede: sem esta ligação ele se considera sempre
// online. Com ela, a busca feita sem rede fica pausada (o cache continua na tela) e é refeita ao reconectar.
// A ligação vale para o app inteiro e dura enquanto ele estiver aberto; por isso nasce com o módulo.
onlineManager.setEventListener((setOnline) =>
	NetInfo.addEventListener((networkState) => {
		// Só `isConnected === false` conta como sem rede. Estado ainda desconhecido (`null`) não segura
		// requisição: se a rede de fato faltar, o client devolve NETWORK_UNAVAILABLE. `isInternetReachable`
		// fica de fora de propósito: a API pode estar na rede local, sem saída para a internet.
		setOnline(networkState.isConnected !== false);
	}),
);

// O TanStack Query também não sabe sozinho se o app está na frente: sem esta ligação ele se considera
// sempre em foco. Com ela, a busca repetida por intervalo (o acompanhamento da geração do plano de aula)
// para com o app minimizado, e o dado vencido das telas abertas é buscado de novo quando o app volta.
focusManager.setEventListener((setFocused) => {
	const subscription = AppState.addEventListener("change", (appState) => {
		setFocused(appState === "active");
	});
	return () => subscription.remove();
});

export const queryClient = new QueryClient({
	defaultOptions: {
		queries: {
			staleTime: QUERY_STALE_TIME_MS,
			gcTime: QUERY_GC_TIME_MS,
			retry: shouldRetryQuery,
		},
		mutations: {
			// Não há fila de escrita offline: sem rede, a mutação falha na hora e a tela avisa, em vez de
			// ficar pausada e ser enviada mais tarde sem o usuário saber.
			networkMode: "always",
		},
	},
});

// O AsyncStorage guarda só o cache de queries. Token nunca passa por aqui: fica no SecureStore.
const persister = createAsyncStoragePersister({
	storage: AsyncStorage,
	key: PERSISTED_CACHE_KEY,
});

export const queryPersistOptions: PersistQueryClientProviderProps["persistOptions"] =
	{
		persister,
		maxAge: PERSISTED_CACHE_MAX_AGE_MS,
	};

/** Apaga o cache em memória e o gravado no aparelho, para o próximo usuário não ver dado do anterior. */
export async function clearPersistedCache(): Promise<void> {
	queryClient.clear();
	await persister.removeClient();
}
