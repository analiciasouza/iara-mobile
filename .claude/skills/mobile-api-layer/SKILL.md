---
name: mobile-api-layer
description: Centraliza toda chamada à API em src/api/ — client.ts com Bearer e erro tipado, um hook TanStack Query por recurso, chaves em um único queryKeys, tipos só de types.gen.ts e datas convertidas só em src/lib/dates.ts. Use sempre que for ler, escrever ou exibir dado do backend.
user-invocable: false
---

# mobile-api-layer

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §4, §5, §7.2 e §8. Em caso de dúvida, o doc prevalece.

## Chamadas

1. Nenhuma tela ou componente chama `fetch`. Toda chamada passa por um hook em `src/api/<recurso>.ts`, que usa `src/api/client.ts`.
2. `client.ts` é o único lugar que monta URL (`EXPO_PUBLIC_API_BASE_URL`), anexa o Bearer, dispara o refresh (skill `auth-session`) e traduz a resposta de erro em exceção tipada.
3. Endpoint que não está no schema gerado não existe: não chame. Se o design precisa dele, o dado fica mockado em `src/mocks/` (skill `iara-app-ui`, regra 4), fora de `src/api/`.
4. Toda listagem da API é paginada (`count`, `next`, `previous`, `results`). Não pagine no cliente o que o backend já pagina.
5. `GET /schedule/lessons/` exige `starts_after` e `starts_before`: peça uma janela por vez, nunca o histórico.

## Tipos

1. Tipo de requisição e resposta vem de `src/api/types.gen.ts`, gerado por `bun run gen:api`.
2. Nunca edite `types.gen.ts` à mão nem escreva `interface` que duplique um tipo da API.
3. Campo que o schema não tem não entra em tipo de API. Se o design o mostra, ele vem do mock (skill `iara-app-ui`, regra 4), com tipo próprio em `src/mocks/`.

## Chaves de cache

1. Toda chave vem de `src/api/query-keys.ts` (`queryKeys`). Nenhuma chave inline em `useQuery`.
2. A chave inclui todo parâmetro que muda o resultado (janela de datas, id, página).
3. Toda `useMutation` invalida, no `onSuccess`, as chaves das listas e do detalhe que ela altera.

## Datas

1. Toda data da API é UTC. A conversão para o fuso local e a formatação ficam em `src/lib/dates.ts`, e só ali.
2. Nenhuma tela usa `new Date(...)`, `toLocale*` ou `date-fns` direto para exibir ou montar data.
3. Ao enviar data, converta para UTC ISO 8601 pela mesma `dates.ts`.

## Checagem antes de terminar

`grep -rn "fetch(" src/app src/components` não retorna nada. Nenhum `queryKey: [` fora de `query-keys.ts`. `dates.ts` tem teste com data fixa.
