---
name: screen-states
description: Toda tela ou bloco com dado do servidor trata carregando, vazio, erro, sem conexão e com dados, e toda mutação mostra progresso, sucesso e erro. Use sempre que for criar ou revisar tela, lista, formulário ou ação que consome useQuery ou useMutation.
user-invocable: false
---

# screen-states

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §9 (estado vazio), §5.3 (erro) e §8 (sem conexão). **O restante desta skill é padrão do projeto, ainda não registrado em documento de decisão** — siga-o, e sinalize no relato quando um estado não tiver sido desenhado.

## Passo a passo

1. Para cada `useQuery`, renderizar explicitamente, nesta ordem de checagem:
   - carregando sem dado em cache → *skeleton* com a forma do conteúdo final, nunca tela em branco;
   - erro sem dado em cache → mensagem em pt-BR e botão "Tentar novamente" chamando `refetch`;
   - sem conexão com dado em cache → o dado, com aviso de que pode estar desatualizado;
   - sucesso com zero itens → estado vazio dizendo o que não existe e a ação para criar ("Nenhuma aula esta semana");
   - sucesso com itens → a tela do design.
2. Usar o estado do design quando ele existir (ex.: lista vazia de atividades). Quando não existir, aplicar o padrão acima e listar no relato.
3. Lista longa usa `FlatList` (ou equivalente virtualizado) com *pull-to-refresh*; troca de filtro ou de semana mantém o dado anterior visível enquanto atualiza.
4. Para cada `useMutation`:
   - botão desabilitado e com indicação de progresso enquanto pendente;
   - sucesso confirmado de forma visível (volta para a lista já atualizada ou mensagem);
   - erro tratado pela skill `form-errors`;
   - ação destrutiva só depois de confirmação em modal, como no design.
5. Mensagem de erro nunca expõe detalhe técnico.
6. Estados reaproveitados (skeleton, estado vazio, erro, aviso sem conexão) são componentes em `src/components/`, não blocos copiados.

## Checagem antes de terminar

Cada tela nova tem teste para carregando, vazio, erro e com dados, com o `client` mockado na fronteira.
