# Git — Fluxo de trabalho

Visão geral do fluxo de git do projeto, para quem contribui. As regras detalhadas e os passo a passo usados pelo agente `git` do Claude Code ficam em `.claude/` e são a fonte da verdade — este documento só resume.

## Branches

```
main      ●───────────────●        produção
           \             /
develop     ●──●──●──●──●          homologação
                \     /
feat/xyz         ●──●              trabalho (nasce da develop, volta por PR)
```

- `main` é produção e `develop` é homologação. Nenhuma das duas é apagada ou reescrita.
- Todo trabalho acontece em uma branch curta criada a partir da `develop`, nomeada `<tipo>/<descricao-em-kebab-case>` (`feat/lesson-plan-list`, `fix/login-token-refresh`).
- A branch volta para a `develop` por pull request. A `develop` é promovida para a `main` em um PR separado.
- Bug urgente em produção segue o fluxo de hotfix: `hotfix/*` a partir da `main`, PR contra a `main` e retorno da correção para a `develop`.

## Commits e PRs

- [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), inteiramente em inglês: `feat(auth): add login screen`.
- Título e descrição de PR também em inglês.
- Antes de abrir PR: `bunx biome check .` e `bunx tsc --noEmit`.
- Sem `--force` em `main`/`develop`, sem `--no-verify`, sem segredos no repositório.

## Usando o Claude Code

| Comando | O que faz |
|---|---|
| `/git [mensagem]` | Adiciona tudo, cria um commit convencional e faz push. Não roda em `main` nem `develop`. |
| `/pr [contexto]` | Commita, publica a branch e abre um PR contra a `develop`. |

Os dois rodam no agente `git`. Outros pedidos (hotfix, reverter um commit, limpar branches) podem ser feitos em linguagem natural.

## Onde fica cada coisa

| Caminho | Conteúdo |
|---|---|
| [`.claude/rules/git.md`](../../.claude/rules/git.md) | Regras obrigatórias |
| [`.claude/agents/git.md`](../../.claude/agents/git.md) | Definição do agente `git` |
| [`.claude/skills/git/SKILL.md`](../../.claude/skills/git/SKILL.md) | Skill `/git`: stage, commit e push |
| [`.claude/commands/pr.md`](../../.claude/commands/pr.md) | Comando `/pr` |
