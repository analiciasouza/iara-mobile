---
name: pr
description: Commita o que estiver pendente, publica a branch e abre um pull request contra a develop. Invocado só pelo usuário via /pr.
argument-hint: "[contexto opcional: issue, draft, revisores...]"
context: fork
agent: git
background: false
disable-model-invocation: true
---

Abrir (ou atualizar) o pull request da branch atual neste repositório.

Contexto extra do usuário (pode estar vazio): $ARGUMENTS

Seguir a skill de referência `pull-request` do início ao fim:

1. Em `main` ou `develop`, criar antes uma branch de trabalho a partir da `origin/develop` (skill `branch-flow`).
2. Commitar o que estiver pendente (skills `git-checks` e `conventional-commits`).
3. Rodar lint e typecheck (skill `git-checks`). Se falharem, parar e relatar.
4. Publicar a branch com `git push -u origin HEAD`.
5. Se já existir PR aberto para a branch, relatar a URL. Senão, abrir com `gh pr create --base develop`, título e descrição em inglês.

A base é sempre `develop`. Só usar `main` como base se o contexto acima pedir explicitamente a promoção `develop` → `main` ou um hotfix (skill `git-hotfix`).

Não pedir confirmação extra para commit/push/abertura do PR — é o propósito deste comando. Continuam valendo os limites de `docs/git-workflow.md`: nunca fazer merge do PR nem force-push sem pedido explícito.

Ao final, reportar: branch, commits incluídos, estado das verificações e URL do PR.
