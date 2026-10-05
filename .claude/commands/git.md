---
description: Adiciona tudo, cria um commit convencional em inglês e faz push (agente git)
argument-hint: "[contexto opcional para a mensagem de commit]"
context: fork
agent: git
---

Execute o fluxo de commit e push como agente `git`.

Contexto extra do usuário para a mensagem (pode estar vazio): $ARGUMENTS

1. Leia `docs/git/rules.md`, `docs/git/skills/commits.md` e `docs/git/skills/branches.md`.
2. Leia o estado: `git status --short --branch`, `git diff` e `git diff --staged`. Se não houver nada para commitar nem para publicar, avise e encerre.
3. Confirme a branch conforme a tabela "Em qual branch commitar" de `branches.md`. Na `main`, crie antes uma branch de trabalho a partir da `origin/develop`.
4. `git add -A`, depois de conferir que não há segredos nem artefatos de build no status.
5. `git commit` com mensagem em Conventional Commits, inteiramente em inglês, escrita a partir do diff real.
6. `git push` — use `git push -u origin HEAD` se a branch não tiver upstream próprio.
7. Relate: branch, hash e mensagem do commit e resultado do push.
