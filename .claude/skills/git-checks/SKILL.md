---
name: git-checks
description: Verificações antes de commitar e de abrir PR — inspeção do que vai em stage (segredos, artefatos, lockfile) e lint/typecheck do projeto. Use antes de `git add` e antes de `gh pr create`.
user-invocable: false
---

# Skill — Verificações

Regras de origem: [`docs/git-workflow.md`](../../../docs/git-workflow.md) §2 (conteúdo do commit) e §4.

O repositório não tem hooks de git nem CI. Estas verificações são a única barreira antes de o código chegar à `develop`.

## 1. Inspeção de stage — antes de todo `git add`

```bash
git status --short --untracked-files=all
```

Olhe principalmente as linhas `??` (arquivos novos): é por elas que segredo e lixo entram com `git add -A`.

| Se aparecer | Faça |
|---|---|
| `.env`, `.env.*`, `*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pem`, `*.key`, `*.mobileprovision`, `google-services.json`, `GoogleService-Info.plist` | Pare e relate. Não commite. |
| `node_modules/`, `.expo/`, `dist/`, `web-build/`, `ios/`, `android/`, `*.tsbuildinfo` | Pare e relate: falta entrada no `.gitignore`. |
| `package-lock.json`, `yarn.lock`, `pnpm-lock.yaml` | Pare e relate: o projeto usa só `bun.lock`. |
| `package.json` alterado sem `bun.lock` (ou o contrário) | Relate a inconsistência antes de commitar. |
| Arquivo binário grande (> 1 MB) fora de `assets/` | Relate e pergunte antes de incluir. |

Atenção: o `.gitignore` cobre `.env*.local`, mas **não** um `.env` simples.

Depois do `git add`, confira o que de fato entrou e procure credencial no conteúdo:

```bash
git diff --staged --stat
git diff --staged | grep -nEi '(api[_-]?key|secret|token|password|authorization|BEGIN [A-Z ]*PRIVATE KEY)' || true
```

Um acerto no `grep` não é prova de segredo (pode ser nome de variável). Leia a linha: se houver um valor real, tire o arquivo do stage com `git restore --staged <arquivo>`, pare e relate.

## 2. Lint e typecheck — antes de todo PR

```bash
bunx biome check .
bunx tsc --noEmit
```

- **Falhou:** pare e relate a saída relevante. Não abra o PR, não corrija o código por conta própria e não rode `biome check --write` — isso altera arquivos do projeto, o que não é papel do agente `git`.
- **Não rodou** (`bunx` ausente, `node_modules` não instalado): não instale nada. Siga com o fluxo e deixe explícito no relato e na seção `Notes` do PR que as verificações não foram executadas.
- No `/git` (commit simples), lint e typecheck são opcionais: rode se o usuário pedir. A inspeção de stage é sempre obrigatória.

## 3. No relato

Diga sempre o estado das verificações: `passed`, `failed` (com o erro) ou `not run` (com o motivo). Nunca descreva como verificado algo que não foi executado.
