Abrir (ou atualizar) o pull request da branch atual neste repositório, seguindo as mesmas
regras do agente `git` (`.cursor/agents/git.md`) e a rule `pull-request.mdc`:

1. Em `main` ou `develop`, criar antes uma branch de trabalho a partir da `origin/develop` (rule `branch-flow.mdc`).
2. Commitar o que estiver pendente (rules `git-checks.mdc` e `conventional-commits.mdc`).
3. Rodar lint e typecheck (rule `git-checks.mdc`). Se falharem, parar e relatar.
4. Publicar a branch com `git push -u origin HEAD`.
5. Se já existir PR aberto para a branch, relatar a URL. Senão, abrir com `gh pr create --base develop`, título e descrição em inglês.

A base é sempre `develop`. Só usar `main` como base se pedido explicitamente para a
promoção `develop` → `main` ou um hotfix (rule `git-hotfix.mdc`).

Não pedir confirmação extra para commit/push/abertura do PR — é o propósito deste comando.
Continuam valendo os limites de `docs/git-workflow.md`: nunca fazer merge do PR nem
force-push sem pedido explícito.

Ao final, reportar: branch, commits incluídos, estado das verificações e URL do PR.
