import { createContext, type ReactNode, use, useEffect, useState } from "react";

import {
	type Credentials,
	fetchCurrentUser,
	requestTokenPair,
	revokeRefreshToken,
} from "@/api/auth";
import { queryKeys } from "@/api/query-keys";
import { queryClient } from "@/lib/query-client";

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
		const refresh = await readStoredRefresh();
		if (refresh) {
			await revokeQuietly(refresh);
		}
		// TODO: desregistrar o aparelho do push antes de limpar a sessão (Fase 10 do `TODO.md`).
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
