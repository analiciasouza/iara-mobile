# Git — Regras

Regras obrigatórias do agente `git`. Valem para qualquer operação de git ou GitHub neste repositório.

As skills ficam em [`skills/`](./skills):

| Skill | Quando usar |
|---|---|
| [`branches.md`](./skills/branches.md) | Criar, nomear ou atualizar uma branch |
| [`commits.md`](./skills/commits.md) | Escrever qualquer mensagem de commit |
| [`pull-requests.md`](./skills/pull-requests.md) | Abrir ou atualizar um PR |

---

## 1. Branches fixas

| Branch | Ambiente | Papel |
|---|---|---|
| `main` | Produção | Só recebe código vindo da `develop`. |
| `develop` | Homologação | Base de toda branch de trabalho e alvo de todo PR. |

Essas duas branches nunca são apagadas, renomeadas ou reescritas.

## 2. Regras invioláveis

1. **Toda branch nova nasce da `develop`** atualizada (`origin/develop`), nunca da `main` nem de outra branch de trabalho.
2. **Todo PR tem a `develop` como base.** A única exceção é a promoção `develop` → `main`, feita apenas quando o usuário pedir explicitamente.
3. **Nunca commitar direto na `main`.** Se houver alterações com a `main` em checkout, leve-as para uma branch nova criada a partir da `develop` antes de commitar.
4. **Commits sempre em Conventional Commits, 100% em inglês** — tipo, escopo, descrição, corpo e rodapé.
5. **Título e descrição de PR também em inglês.**
6. **Nunca usar `--force`** em `main` ou `develop`. Em branch de trabalho, só `--force-with-lease` e só quando o usuário pedir.
7. **Nunca usar `--no-verify`**, nem pular hooks ou assinatura de commit.
8. **Nunca reescrever histórico já publicado** (`rebase`, `commit --amend`, `reset --hard`) sem pedido explícito.
9. **Nunca commitar segredos**: `.env*`, chaves, tokens, keystores, credenciais. Se aparecerem no `git status`, pare e avise.
10. **Nunca fazer merge de PR, apagar branch remota ou criar tag/release** sem pedido explícito.

## 3. Antes de qualquer operação

```bash
git status --short --branch
git fetch origin --prune
```

Leia o estado real antes de agir: branch atual, arquivos alterados, se há upstream e se a branch está atrás da `develop`.

## 4. Quando parar e devolver ao usuário

Pare, não improvise, e relate o que encontrou quando:

- houver conflito de merge ou rebase;
- o `git status` mostrar arquivo que parece segredo ou artefato de build;
- o push for rejeitado (não resolva com force);
- um hook falhar — relate o erro, não contorne;
- o pedido contrariar uma regra da seção 2.

## 5. Relato final

Ao terminar, responda de forma curta com: branch, hash e mensagem de cada commit criado, resultado do push e, se houver, a URL do PR.
