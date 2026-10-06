---
name: git-undo
description: Como desfazer com segurança — tirar arquivo do stage, desfazer ou corrigir o último commit, reverter commit já publicado, recuperar commit ou branch perdidos. Use quando o usuário pedir para desfazer, reverter ou recuperar algo no git.
user-invocable: false
---

# Skill — Desfazer e recuperar

Regras de origem: [`docs/git-workflow.md`](../../../docs/git-workflow.md) §2 (histórico e trabalho local).

Antes de desfazer qualquer coisa, descubra duas coisas: **o que já foi publicado** e **se há trabalho não commitado** que pode ser perdido.

```bash
git status --short --branch
git log --oneline -10
git log --oneline @{u}..HEAD 2>/dev/null     # commits que ainda não foram publicados
```

## Escolher o caminho

| Situação | Comando | Perde trabalho? |
|---|---|---|
| Tirar arquivo do stage | `git restore --staged <arquivo>` | Não |
| Desfazer o último commit **não publicado**, mantendo as alterações | `git reset --soft HEAD~1` | Não |
| Corrigir a mensagem do último commit **não publicado** | `git commit --amend` | Não |
| Desfazer um commit **já publicado** | `git revert <hash>` e push | Não |
| Desfazer um merge já publicado | `git revert -m 1 <hash-do-merge>` | Não |
| Descartar alterações locais de um arquivo | `git restore <arquivo>` | **Sim** |
| Voltar a branch para um commit anterior | `git reset --hard <hash>` | **Sim** |
| Apagar arquivos não rastreados | `git clean -fd` | **Sim** |

## Regras

- **Publicado se desfaz com `revert`**, nunca com `reset` + force. O `revert` cria um commit novo e não reescreve o histórico de ninguém.
- **Não publicado** pode ser ajustado com `reset --soft` ou `--amend`, desde que seja o que o usuário pediu.
- Os comandos da coluna **Sim** só rodam com pedido explícito que cite o que será descartado. "Limpa isso aí" não basta: liste o que seria perdido e confirme.
- Antes de qualquer comando que perde trabalho, mostre o que vai embora:
  ```bash
  git diff --stat              # alterações que restore/reset --hard descartariam
  git clean -nd                # simulação: o que o clean apagaria
  ```
- Nunca desfaça nada em `main` ou `develop` com `reset`. Nessas branches, só `revert` por PR.

## Mensagem do revert

O `git revert` gera a mensagem no formato esperado. Mantenha-a e acrescente o motivo:

```
revert: feat(auth): add biometric login

This reverts commit 1a2b3c4.

Crashes on Android 12 devices without enrolled biometrics.
```

## Recuperar algo perdido

Quase tudo que já foi commitado pode ser recuperado pelo reflog por cerca de 90 dias:

```bash
git reflog -20
git branch recovered/<descricao> <hash>      # recupera sem mexer na branch atual
```

Recupere sempre criando uma branch nova a partir do hash, em vez de mover a branch atual. Alterações que nunca foram commitadas nem colocadas em stage não são recuperáveis pelo git — diga isso com clareza em vez de tentar.

## Stash

Não use `git stash` por conta própria para contornar um bloqueio (troca de branch recusada, pull com árvore suja): pare e relate. Se o usuário pedir, use `git stash push -m "<descrição>"` e informe no relato que há um stash pendente. Nunca `stash drop` ou `stash clear` sem pedido.
