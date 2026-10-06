---
name: iara-app-ui
description: Design do app mobile IARA — tokens (cores, tipografia, raios, espaçamento), layout (cabeçalho curvo, barra de cinco abas, área segura), componentes recorrentes e as telas, cada uma ligada à rota e aos endpoints da API. Use antes de criar ou alterar qualquer tela, layout ou componente visual em src/.
user-invocable: false
---

# iara-app-ui

Descreve **o que o design é**. O **como aplicar** fica nas skills de processo (`design-tokens`, `screen-states`, `native-accessibility`, `mobile-api-layer`) — esta skill não repete a regra delas, só aponta.

Fonte: protótipo do Figma "IARA" (app), documentado em `docs/design/IARA design app e gerenciador web.pdf`, **páginas 1 a 11** e a tabela "Pontos de atenção" da página 17. Da página 12 em diante é o painel web, fora deste repositório.

## Precedência

1. **O design (PDF/Figma) vence esta skill.** Diferença encontrada → avisar o usuário e corrigir aqui no mesmo diff.
2. **A API vence o design no que é dado.** Campo e ação conferidos contra o schema OpenAPI (`src/api/types.gen.ts` quando existir). Se o schema mudar, ele vence este arquivo.
3. **`architecture-mobile.md` vence esta skill no que é regra** (camadas, sessão, polling, offline, push).
4. **Valor marcado ⚠️ foi lido de imagem ou não está no design: é "a confirmar"** (lista em [`TODO.md`](../../../TODO.md) §2). Nunca troque por um valor estimado nem remova a marca sem confirmação do usuário. Precisando do valor para implementar, pare e pergunte.

## O que está em cada arquivo

| Tarefa | Ler |
|---|---|
| Cor, tipografia, raio, espaçamento | [`references/tokens.md`](references/tokens.md) |
| Cabeçalho, barra de abas, área segura, modais | [`references/layout.md`](references/layout.md) |
| Criar ou estilizar componente | [`references/components.md`](references/components.md) |
| Implementar uma tela: rota, endpoints e o que é mockado | [`references/screens.md`](references/screens.md) |

## Regras próprias desta skill

1. **Só o tema claro.** O design não tem tema escuro; não implemente um.
2. **Cinco abas, nesta ordem:** Início, Planos de Aula, Agenda, Bem-Estar, Perfil. Nenhuma tela monta barra de abas ou cabeçalho próprios.
3. **Todo texto de tela em pt-BR**, como no design, já com as correções da tabela "Pontos de atenção" (listadas em `screens.md`).
4. **Item "mockado"** é o que o design mostra e a API ainda não atende (lista em [`TODO.md`](../../../TODO.md) §1). O app segue o design, e o que falta fica mockado até o backend entregar:
   - o dado de exemplo e a ação simulada moram em **um único módulo por recurso, em `src/mocks/`** — nunca espalhados na tela nem dentro de `src/api/`;
   - a tela consome o mock pelo mesmo formato de hook que usará com a API real, para a troca ser de uma linha;
   - cada mock tem um `TODO` que cita o item do `TODO.md` que o resolve;
   - mock nunca vai para a API real: uma ação mockada não dispara chamada de rede;
   - o relato final lista tudo o que ficou mockado.
5. **Não crie tela, campo ou ação que o design não mostra**, nem remova um item mockado por conta própria.
6. Divergência entre o design e a API ou a arquitetura que não esteja listada em `screens.md`: pare e pergunte ao usuário, com as opções.

## Checagem antes de terminar

Comparar a tela rodando com a página do PDF: texto, ordem dos blocos, cores e estados. Relatar o que ficou mockado, o que ficou "a confirmar" e toda diferença que sobrou.
