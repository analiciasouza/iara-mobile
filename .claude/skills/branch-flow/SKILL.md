---
name: branch-flow
description: Fluxo de branches do repositório (main/develop + branches de trabalho) — use ao criar, nomear, atualizar ou limpar uma branch, ou para decidir em qual branch commitar.
user-invocable: false
---

# Skill — Fluxo de branches

Regras de origem: [`docs/git-workflow.md`](../../../docs/git-workflow.md) §1 e §2.

## Modelo

```
main      ●───────────────●        produção
           \             /
develop     ●──●──●──●──●          homologação
                \     /
feat/xyz         ●──●              trabalho (nasce da develop, volta por PR)
```

- `main` e `develop` são fixas.
- Todo trabalho acontece em uma branch curta, ramificada da `develop`. A única exceção é o hotfix, descrito em [`git-hotfix`](../git-hotfix/SKILL.md).
- A branch volta para a `develop` por PR. A `develop` é promovida para a `main` em um passo separado.

## Nomenclatura

`<tipo>/<descricao-curta-em-kebab-case>`, em inglês, sem acentos, até ~40 caracteres.

O tipo é o mesmo do Conventional Commit predominante na branch:

| Prefixo | Uso |
|---|---|
| `feat/` | Nova funcionalidade |
| `fix/` | Correção de bug |
| `docs/` | Documentação |
| `refactor/` | Refatoração sem mudança de comportamento |
| `chore/` | Manutenção, dependências, configuração |
| `test/` | Testes |
| `perf/` | Performance |
| `style/` | Formatação, sem mudança de lógica |
| `build/` | Build e dependências de build |
| `ci/` | Pipelines |
| `hotfix/` | Correção urgente em produção — nasce da `main`, ver [`git-hotfix`](../git-hotfix/SKILL.md) |

Exemplos: `feat/lesson-plan-list`, `fix/login-token-refresh`, `docs/git-workflow`.

## Criar uma branch

Sempre a partir da `origin/develop` recém-buscada:

```bash
git fetch origin --prune
git switch -c <tipo>/<descricao> origin/develop
```

O `git switch -c` leva junto as alterações não commitadas da árvore de trabalho. Se ele recusar por conflito com arquivos locais, **pare e relate** — não use `stash`, `reset` ou `checkout --force` por conta própria.

Depois de criar a partir de `origin/develop`, o upstream fica apontando para a `develop`. Corrija no primeiro push:

```bash
git push -u origin HEAD
```

## Em qual branch commitar

| Branch atual | O que fazer |
|---|---|
| Branch de trabalho (`feat/…`, `fix/…`) | Commitar nela. |
| `main` ou `develop` | Nunca commitar. Criar uma branch de trabalho a partir da `origin/develop` e commitar lá. |
| `HEAD` destacado ou operação em andamento (merge, rebase, cherry-pick) | Parar e relatar. |

## Manter a branch atualizada

Se a branch estiver atrás da `develop`, avise no relato. Só atualize quando o usuário pedir, e prefira merge (não reescreve histórico publicado):

```bash
git fetch origin
git merge origin/develop
```

Em caso de conflito, pare e relate os arquivos em conflito.

## Depois do merge

Quando o usuário pedir para limpar branches já integradas:

```bash
git fetch origin --prune
git switch develop && git merge --ff-only origin/develop
git branch --merged origin/develop      # candidatas
git branch -d <branch>                  # -d, nunca -D
```

- Use sempre `-d`: ele recusa apagar branch com commits não integrados. Se recusar, relate — não troque por `-D`. PRs integrados com *squash* não aparecem como merged; nesse caso confirme com `gh pr view <branch> --json state` e peça confirmação ao usuário antes de qualquer `-D`.
- Nunca apague `main`, `develop` nem a branch em checkout.
- Branch remota só é apagada com pedido explícito (`git push origin --delete <branch>`).
