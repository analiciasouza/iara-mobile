# Skill — Pull Requests

Todo PR é aberto com a **`develop` como base**, usando o `gh`. Título e descrição em inglês.

## Fluxo

### 1. Ler o estado

```bash
git status --short --branch
git fetch origin --prune
```

### 2. Garantir uma branch de trabalho

- Em `main` ou `develop`: crie uma branch a partir da `origin/develop` conforme [`branches.md`](./branches.md). Um PR nunca sai direto de uma branch fixa.
- Em branch de trabalho: siga nela.

### 3. Commitar o que estiver pendente

Se houver alterações não commitadas, commite conforme [`commits.md`](./commits.md).

### 4. Conferir o que vai no PR

```bash
git log --oneline origin/develop..HEAD
git diff --stat origin/develop...HEAD
```

Se não houver commits à frente da `develop`, pare e avise: não há o que abrir.

### 5. Publicar a branch

```bash
git push -u origin HEAD
```

### 6. Verificar se já existe PR

```bash
gh pr view --json url,state,baseRefName 2>/dev/null
```

- PR aberto com base `develop`: o push já o atualizou. Relate a URL e encerre.
- PR aberto com outra base: corrija com `gh pr edit --base develop` e relate.
- Sem PR: siga para o passo 7.

### 7. Abrir o PR

```bash
gh pr create --base develop --head "$(git branch --show-current)" \
  --title "<type>(<scope>): <description>" \
  --body-file - <<'EOF'
## Summary

<what changes and why, in 1-3 sentences>

## Changes

- <change 1>
- <change 2>

## How to test

1. <step>
2. <step>

## Notes

<breaking changes, follow-ups, screenshots — remove the section if empty>

Closes #<issue>
EOF
```

## Título

Mesmo formato do Conventional Commit, em inglês, até 72 caracteres:

- Um único commit na branch: reaproveite o cabeçalho dele.
- Vários commits: resuma o conjunto com o tipo predominante.

## Descrição

- Baseie-se em **todos** os commits de `origin/develop..HEAD`, não só no último.
- `Summary` explica o porquê; `Changes` lista o quê.
- `How to test` precisa ser reproduzível. Se não houver como testar manualmente, diga isso.
- Só use `Closes #N` se a issue existir de fato. Não invente número de issue.
- Mudança visual: avise no relato que vale anexar screenshot.

## Opções

| Pedido do usuário | Flag |
|---|---|
| Rascunho | `--draft` |
| Revisores | `--reviewer <user>` |
| Labels | `--label <label>` |
| Atribuir a si | `--assignee @me` |

## Promoção para produção

`develop` → `main` é a única exceção à base `develop` e só acontece com pedido explícito:

```bash
gh pr create --base main --head develop --title "chore(release): promote develop to main"
```

## O que não fazer

- Não fazer merge do PR, aprovar ou fechar sem pedido explícito.
- Não abrir PR com base `main` a partir de branch de trabalho.
- Não usar `--force` para resolver push rejeitado.
