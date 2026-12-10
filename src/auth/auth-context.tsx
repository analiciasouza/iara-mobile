import { createContext, type ReactNode, use, useEffect, useState } from "react";

import {
	type Credentials,
	fetchCurrentUser,
	requestTokenPair,
	revokeRefreshToken,
} from "@/api/auth";
import { unregisterPushDevice } from "@/api/push-devices";
import { queryKeys } from "@/api/query-keys";
import { queryClient } from "@/lib/query-client";

import { readPushDeviceId } from "./push-device-storage";
import { bindSessionToApi, discardLocalSession } from "./refresh-queue";
import { clearTokenPair, readTokenPair, saveTokenPair } from "./token-storage";

// `restoring` é o intervalo em que o app ainda lê o SecureStore: nesse estado ninguém sabe se há
// sessão, e nenhuma tela deve aparecer.
export type AuthStatus = "restoring" | "signed-out" | "signed-in";

// O app é do professor: o administrador usa o gerenciador web (decisão da usuária em 10 de
// outubro de 2026). O bloqueio é um resultado esperado do login, não uma exceção.
export type SignInOutcome = "signed-in" | "admin-not-allowed";

type AuthContextValue = {
	status: AuthStatus;
	signIn: (credentials: Credentials) => Promise<SignInOutcome>;
	signOut: () => Promise<void>;
};

const ADMIN_ROLE = "ADMIN";

// Único Context do app: sessão é estado global de cliente. Dado de servidor (inclusive o
// usuário de `GET /auth/me/`) fica no cache de queries, nunca aqui.
const AuthContext = createContext<AuthContextValue | null>(null);

// Melhor esforço: a sessão é descartada no aparelho mesmo que o backend não confirme.
async function revokeQuietly(refresh: string): Promise<void> {
	try {
		await revokeRefreshToken(refresh);
	} catch {
		// Sem rede ou com erro do backend o refresh só deixa de valer quando expirar.
	}
}

// Melhor esforço: sem o id, sem rede ou com erro do backend, o logout segue. O registro que ficar
// no backend só passa a outra conta quando ela registrar o mesmo token (o backend faz
// `update_or_create` pelo token, `architecture-mobile.md` §7.4).
async function unregisterPushDeviceQuietly(): Promise<void> {
	try {
		const pushDeviceId = await readPushDeviceId();
		if (pushDeviceId) {
			await unregisterPushDevice(pushDeviceId);
		}
	} catch {
		// O aparelho pode continuar recebendo push desta conta até o próximo registro.
	}
}

async function readStoredRefresh(): Promise<string | null> {
	try {
		const stored = await readTokenPair();
		return stored?.refresh ?? null;
	} catch {
		return null;
	}
}

type AuthProviderProps = {
	children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
	const [status, setStatus] = useState<AuthStatus>("restoring");

	useEffect(() => {
		let isMounted = true;
		const unbindSession = bindSessionToApi(() => setStatus("signed-out"));

		// Ter o par gravado basta para entrar: a validade do refresh só é conferida na primeira
		// requisição, o que mantém o app abrindo sem rede.
		readStoredRefresh().then((refresh) => {
			if (isMounted) {
				setStatus(refresh ? "signed-in" : "signed-out");
			}
		});

		return () => {
			isMounted = false;
			unbindSession();
		};
	}, []);

	const signIn = async (credentials: Credentials): Promise<SignInOutcome> => {
		const tokenPair = await requestTokenPair(credentials);
		await saveTokenPair(tokenPair);

		const abandonNewSession = async () => {
			await revokeQuietly(tokenPair.refresh);
			await clearTokenPair();
		};

		try {
			const currentUser = await fetchCurrentUser();
			if (currentUser.role === ADMIN_ROLE) {
				await abandonNewSession();
				return "admin-not-allowed";
			}
			queryClient.setQueryData(queryKeys.me, currentUser);
		} catch (error) {
			// Sem saber quem entrou, o par não fica no aparelho: na próxima abertura ele valeria
			// como sessão, sem a conferência do perfil.
			await abandonNewSession();
			throw error;
		}

		setStatus("signed-in");
		return "signed-in";
	};

	const signOut = async (): Promise<void> => {
		// Antes de revogar o refresh: o `DELETE` precisa da sessão, e pode renová-la se o access
		// tiver vencido. Por isso o refresh é lido só depois.
		await unregisterPushDeviceQuietly();
		const refresh = await readStoredRefresh();
		if (refresh) {
			await revokeQuietly(refresh);
		}
		await discardLocalSession();
		setStatus("signed-out");
	};

	return (
		<AuthContext value={{ status, signIn, signOut }}>{children}</AuthContext>
	);
}

export function useAuth(): AuthContextValue {
	const auth = use(AuthContext);
	if (!auth) {
		throw new Error("useAuth must be used inside AuthProvider");
	}
	return auth;
}
