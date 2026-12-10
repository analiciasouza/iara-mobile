# Git — Fluxo de trabalho e regras

Fonte da verdade do fluxo de git e GitHub deste repositório. Vale para quem contribui, para o agente `git` do Claude Code e para a sessão principal. Os passo a passo derivados destas regras ficam nas skills em `.claude/skills/` (§6).

```
main      ●───────────────●        produção
           \             /
develop     ●──●──●──●──●          homologação
                \     /
feat/xyz         ●──●              trabalho (nasce da develop, volta por PR)
```

---

## 1. Branches fixas

| Branch | Ambiente | Papel |
|---|---|---|
| `main` | Produção | Só recebe código vindo da `develop` ou de um hotfix. |
| `develop` | Homologação | Base de toda branch de trabalho e alvo de todo PR. |

Essas duas branches nunca são apagadas, renomeadas ou reescritas.

## 2. Regras invioláveis

### Fluxo

1. **Toda branch nova nasce da `develop`** atualizada (`origin/develop`), nunca da `main` nem de outra branch de trabalho.
2. **Todo PR tem a `develop` como base.**
3. As únicas exceções às regras 1 e 2 são a promoção `develop` → `main` e o hotfix (`hotfix/*` a partir da `main`). Ambas só acontecem **com pedido explícito do usuário**.
4. **Nunca commitar nem dar push direto na `main` ou na `develop`.** Se houver alterações com uma delas em checkout, leve-as para uma branch nova criada a partir da `origin/develop` (`git switch -c <tipo>/<descricao> origin/develop`) antes de commitar.

### Mensagens

5. **Commits sempre em Conventional Commits, 100% em inglês** — tipo, escopo, descrição, corpo e rodapé.
6. **Título e descrição de PR também em inglês.**

### Histórico e trabalho local

7. **Nunca usar `--force`** em `main` ou `develop`. Em branch de trabalho, só `--force-with-lease` e só quando o usuário pedir.
8. **Nunca usar `--no-verify`**, nem pular hooks ou assinatura de commit.
9. **Nunca reescrever histórico já publicado** (`rebase`, `commit --amend`, `reset`) sem pedido explícito.
10. **Nunca descartar trabalho não commitado** sem pedido explícito: `reset --hard`, `clean -fd`, `restore .`, `checkout -- .`, `stash drop`/`stash clear`. Na dúvida, o trabalho do usuário fica onde está.
11. **Nunca alterar configuração do git** (`git config`, `.git/hooks`, remotes) nem configurações do repositório no GitHub (proteção de branch, visibilidade, secrets, colaboradores).

### Conteúdo do commit

12. **Nunca commitar segredos**: `.env` e `.env.*`, chaves, tokens, keystores e credenciais nativas (`*.jks`, `*.keystore`, `*.p8`, `*.p12`, `*.pem`, `*.key`, `*.mobileprovision`, `google-services.json`, `GoogleService-Info.plist`). Se aparecerem no `git status`, pare e avise — mesmo que o usuário tenha pedido para "adicionar tudo".
13. **Nunca commitar artefatos gerados**: `node_modules/`, `.expo/`, `dist/`, `web-build/`, `/ios`, `/android`, `*.tsbuildinfo`.
14. **Um único lockfile: `bun.lock`.** Se aparecer `package-lock.json`, `yarn.lock` ou `pnpm-lock.yaml`, pare e avise. Mudança em `package.json` vai no mesmo commit que a mudança correspondente em `bun.lock`.

### GitHub

15. **Nunca fazer merge, aprovar ou fechar PR, apagar branch remota ou criar tag/release** sem pedido explícito.
16. **Operar só neste repositório e no remote `origin`.** Não abrir, comentar ou fechar issues e PRs de terceiros.

## 3. Antes de qualquer operação

```bash
git status --short --branch
git fetch origin --prune
```

Leia o estado real antes de agir: branch atual, arquivos alterados, se há upstream e se a branch está atrás da `develop`.

## 4. Quando parar e devolver ao usuário

Pare, não improvise, e relate o que encontrou quando:

- houver conflito de merge ou rebase;
- o `git status` mostrar arquivo que parece segredo, artefato gerado ou lockfile estranho;
- o push for rejeitado (não resolva com force);
- um hook ou uma verificação (`bunx biome check .`, `bunx tsc --noEmit`) falhar — relate o erro, não contorne;
- houver operação em andamento que você não iniciou (`MERGING`, `REBASING`, `CHERRY-PICKING`, `BISECTING`);
- o `HEAD` estiver destacado (*detached*);
- o pedido contrariar uma regra da seção 2.

## 5. Relato final

Ao terminar, responda de forma curta com: branch, hash e mensagem de cada commit criado, resultado do push e, se houver, a URL do PR. Diga também o que **não** foi feito ou não pôde ser verificado (verificação pulada, arquivo deixado fora do commit, branch atrás da `develop`).

## 6. Onde ficam os procedimentos

| Arquivo | Papel |
|---|---|
| [`.claude/agents/git.md`](../.claude/agents/git.md) | Agente `git` |
| `.claude/skills/branch-flow/` | Referência: criar, nomear, atualizar e limpar branch |
| `.claude/skills/conventional-commits/` | Referência: escrever commits |
| `.claude/skills/pull-request/` | Referência: abrir e atualizar PR, promoção `develop` → `main` |
| `.claude/skills/git-checks/` | Referência: inspeção de stage, lint e typecheck |
| `.claude/skills/git-hotfix/` | Referência: correção urgente em produção |
| `.claude/skills/git-undo/` | Referência: desfazer, reverter e recuperar |
| `.claude/skills/git/` | Ação `/git`: stage, commit e push |
| `.claude/skills/pr/` | Ação `/pr`: commit, push e PR contra a `develop` |

As skills de referência são pré-carregadas pelo agente `git` e não aparecem no menu `/`. As de ação só são disparadas pelo usuário.
