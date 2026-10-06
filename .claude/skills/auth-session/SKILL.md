---
name: auth-session
description: Sessão do app — tokens no SecureStore (nunca AsyncStorage), fila única de refresh no 401, auth gate no layout raiz e limpeza completa no logout. Use sempre que for tocar em login, logout, token, rota protegida ou no client da API.
user-invocable: false
---

# auth-session

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §3 e §6. Em caso de dúvida, o doc prevalece.

## Passo a passo

1. **Token só em `expo-secure-store`**, por `src/auth/token-storage.ts`. Nunca em `AsyncStorage`, estado global, log ou variável `EXPO_PUBLIC_*`.
2. Login: `POST /auth/token/` → guardar o par → `GET /auth/me/` → registrar o aparelho para push (skill `push-notifications`).
3. **Fila de refresh é obrigatória** (`src/auth/refresh-queue.ts`): no primeiro 401, segurar as novas chamadas, fazer um único `POST /auth/token/refresh/`, guardar o novo par e reexecutar as chamadas da fila. Nunca dois refreshes em paralelo — o backend rotaciona o refresh e o primeiro invalida os demais.
4. Refresh recusado (401): limpar o SecureStore e o cache de queries e voltar ao login.
5. **O auth gate fica só em `src/app/_layout.tsx`.** Nenhuma tela decide sozinha se está protegida.
6. O único Context do app é o de autenticação (`src/auth/auth-context.tsx`). Dado de servidor nunca vai para Context.
7. Logout: `POST /auth/logout/` com o refresh, desregistrar o aparelho, limpar SecureStore e cache persistido, voltar ao login.

## Checagem antes de terminar

`refresh-queue.ts` tem teste simulando vários 401 concorrentes com um único refresh. `grep -rn "AsyncStorage" src/auth` não retorna nada.
