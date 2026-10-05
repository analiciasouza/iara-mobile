# Skill — Fluxo de branches

## Modelo

```
main      ●───────────────●        produção
           \             /
develop     ●──●──●──●──●          homologação
                \     /
feat/xyz         ●──●              trabalho (nasce da develop, volta por PR)
```

- `main` e `develop` são fixas.
- Todo trabalho acontece em uma branch curta, ramificada da `develop`.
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
| `develop` | Commitar nela só no `/git`. No `/pr`, criar uma branch de trabalho antes. |
| `main` | Nunca commitar. Criar uma branch de trabalho a partir da `develop` e commitar lá. |

## Manter a branch atualizada

Se a branch estiver atrás da `develop`, avise no relato. Só atualize quando o usuário pedir, e prefira merge (não reescreve histórico publicado):

```bash
git fetch origin
git merge origin/develop
```

Em caso de conflito, pare e relate os arquivos em conflito.
