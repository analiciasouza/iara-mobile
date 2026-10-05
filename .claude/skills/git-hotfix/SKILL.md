---
name: git-hotfix
description: Fluxo de hotfix — correção urgente de bug em produção, com branch a partir da main, PR contra a main e retorno da correção para a develop. Use só quando o usuário pedir explicitamente um hotfix.
user-invocable: false
---

# Skill — Hotfix

Regras de origem: [`docs/git-workflow.md`](../../../docs/git-workflow.md) §2, regra 3.

Um hotfix corrige um bug que está em **produção** e não pode esperar a próxima promoção `develop` → `main`. É a única situação em que uma branch nasce da `main` e um PR de branch de trabalho tem a `main` como base.

```
main      ●────────●───────●      produção
           \      / \
hotfix/x    ●────●   \            nasce da main, volta por PR
                      \
develop   ●──●──●──────●          recebe a correção de volta
```

## Quando usar

Só com **pedido explícito** do usuário ("hotfix", "corrigir direto em produção"). Um bug comum segue o fluxo normal: `fix/*` a partir da `develop`. Se houver dúvida sobre a urgência, pergunte — não decida sozinho pular a homologação.

## Fluxo

### 1. Criar a branch a partir da `main`

```bash
git fetch origin --prune
git switch -c hotfix/<descricao-curta> origin/main
```

### 2. Commitar a correção

Conforme [`conventional-commits`](../conventional-commits/SKILL.md), com tipo `fix`. O hotfix leva **só** a correção: sem refatoração, sem mudança de dependência não relacionada.

### 3. Verificar e publicar

Rode as verificações de [`git-checks`](../git-checks/SKILL.md) e publique:

```bash
git push -u origin HEAD
```

### 4. Abrir o PR contra a `main`

```bash
gh pr create --base main --head "$(git branch --show-current)" \
  --title "fix(<scope>): <description>" \
  --body-file - <<'EOF'
## Summary

<what is broken in production and how this fixes it>

## Changes

- <change>

## How to test

1. <step>

## Notes

Hotfix: branched from `main`. Must be merged back into `develop` after release.
EOF
```

O merge do PR é do usuário (ver [`docs/git-workflow.md`](../../../docs/git-workflow.md) §2, regra 15).

### 5. Levar a correção de volta para a `develop`

Só depois de o hotfix estar na `main`, e só quando o usuário confirmar. Sem este passo, a correção some na próxima promoção.

```bash
git fetch origin --prune
git switch -c chore/backmerge-<descricao-curta> origin/develop
git merge origin/main
git push -u origin HEAD
gh pr create --base develop --title "chore: merge hotfix <descricao> back into develop"
```

Em caso de conflito no `git merge`, pare e relate os arquivos.

## No relato

Informe sempre se o passo 5 ficou pendente. Um hotfix sem retorno para a `develop` é trabalho incompleto.
