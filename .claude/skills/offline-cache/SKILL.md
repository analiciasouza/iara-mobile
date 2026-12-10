---
name: offline-cache
description: Cache de queries persistido em AsyncStorage para o app abrir com conteúdo sem rede — o que é legível offline e como avisar que criar ou editar exige conexão. Use ao montar o query client ou qualquer tela que precise funcionar sem internet.
user-invocable: false
---

# offline-cache

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §8 e §7.2. Em caso de dúvida, o doc prevalece.

## Passo a passo

1. O query client fica em `src/lib/query-client.ts`, com `PersistQueryClientProvider` e persister de `AsyncStorage`.
2. `AsyncStorage` guarda só o cache de queries. Token nunca vai para lá (skill `auth-session`).
3. O que precisa abrir sem rede:

   | Escopo | Sem conexão |
   |---|---|
   | Agenda da semana | Legível do cache — requisito |
   | Planos já gerados | Legíveis do cache |
   | Bem-estar | Lista legível; mídia depende de rede |
   | Criar ou editar aula, atividade e plano | Exige rede |

4. **Não há fila de escrita offline.** Ao tentar criar ou editar sem rede, mostrar mensagem clara em pt-BR e manter o que o usuário digitou. Nunca falhar em silêncio nem enfileirar para depois.
5. Dado vindo do cache sem rede é exibido com indicação de que pode estar desatualizado (skill `screen-states`).
6. No logout, o cache persistido é apagado.

## Checagem antes de terminar

A agenda abre com o cache e a rede desligada. Uma mutação sem rede mostra a mensagem e não perde o formulário.
