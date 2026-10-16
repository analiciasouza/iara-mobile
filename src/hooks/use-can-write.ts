import { useIsOnline } from "./use-is-online";

/**
 * Diz se a tela pode oferecer as ações que gravam no servidor (criar, editar, excluir, vincular,
 * cancelar). Não há fila de escrita offline (`architecture-mobile.md` §8): sem rede, essas ações
 * ficam desabilitadas, o aviso de sem conexão explica o motivo, e o que já foi digitado continua
 * no formulário. Estado de rede desconhecido conta como online; se a rede de fato faltar, o envio
 * falha com a mensagem de conexão.
 */
export function useCanWrite(): boolean {
	return useIsOnline();
}
