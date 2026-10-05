---
description: Commita, publica a branch e abre um PR contra a develop (agente git)
argument-hint: "[contexto opcional: issue, draft, revisores...]"
context: fork
agent: git
---

Execute o fluxo de pull request como agente `git`.

Contexto extra do usuário (pode estar vazio): $ARGUMENTS

1. Leia `docs/git/rules.md` e as três skills em `docs/git/skills/` (`branches.md`, `commits.md`, `pull-requests.md`).
2. Siga o fluxo de `pull-requests.md` do início ao fim:
   - se a branch atual for `main` ou `develop`, crie uma branch de trabalho a partir da `origin/develop`;
   - commite o que estiver pendente em Conventional Commits, em inglês;
   - publique a branch com `git push -u origin HEAD`;
   - se já existir PR aberto para a branch, apenas relate a URL;
   - senão, abra o PR com `gh pr create --base develop`, com título e descrição em inglês.
3. A base é sempre `develop`. Só use `main` como base se o contexto acima pedir explicitamente a promoção `develop` → `main`.
4. Relate: branch, commits incluídos e URL do PR.
