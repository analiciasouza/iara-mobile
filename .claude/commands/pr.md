---
description: Commita, publica a branch e abre um PR contra a develop (agente git)
argument-hint: "[contexto opcional: issue, draft, revisores...]"
context: fork
agent: git
---

Execute o fluxo de pull request como agente `git`.

Contexto extra do usuário (pode estar vazio): $ARGUMENTS

1. Leia `.claude/rules/git.md`.
2. Siga este fluxo do início ao fim:
   - se a branch atual for `main` ou `develop`, crie uma branch de trabalho a partir da `origin/develop`;
   - commite o que estiver pendente em Conventional Commits, em inglês;
   - rode `bunx biome check .` e `bunx tsc --noEmit`; se falharem, pare e relate; se não puderem rodar, siga e registre isso no relato;
   - publique a branch com `git push -u origin HEAD`;
   - se já existir PR aberto para a branch, apenas relate a URL;
   - senão, abra o PR com `gh pr create --base develop`, com título e descrição em inglês.
3. A base é sempre `develop`. Só use `main` como base se o contexto acima pedir explicitamente a promoção `develop` → `main` ou um hotfix.
4. Relate: branch, commits incluídos, estado das verificações e URL do PR.
