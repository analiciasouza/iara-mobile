import type { ReactNode } from "react";

import { ErrorState } from "@/components/ui/error-state";
import { LoadingState } from "@/components/ui/loading-state";
import { OfflineNotice } from "@/components/ui/offline-notice";
import type { QueryScreenState } from "@/hooks/use-query-screen-state";

type QueryStateViewProps = {
	state: QueryScreenState;
	// O que o leitor de tela anuncia enquanto carrega.
	loadingLabel?: string;
	// Skeletons com a forma do conteúdo final; sem eles, os blocos genéricos do `LoadingState`.
	skeleton?: ReactNode;
	// `false` quando a tela tem vários blocos e mostra um aviso de sem conexão só, acima de todos.
	showOfflineNotice?: boolean;
	// A tela com dados. Só é desenhada quando há dado para todas as buscas.
	children: ReactNode;
};

/**
 * Desenha o estado de uma tela que depende do servidor: carregando, erro (ou sem conexão e sem
 * cache) com nova tentativa, ou o conteúdo, com o aviso de sem conexão quando ele vem do cache.
 * O estado vazio é da tela, que sabe o que não existe.
 */
export function QueryStateView({
	state,
	loadingLabel,
	skeleton,
	showOfflineNotice = true,
	children,
}: QueryStateViewProps) {
	if (state.kind === "loading") {
		return <LoadingState label={loadingLabel}>{skeleton}</LoadingState>;
	}

	if (state.kind === "error") {
		return (
			<ErrorState
				message={state.message}
				onRetry={state.retry}
				retrying={state.isRetrying}
			/>
		);
	}

	return (
		<>
			{state.isOffline && showOfflineNotice ? <OfflineNotice /> : null}
			{children}
		</>
	);
}
