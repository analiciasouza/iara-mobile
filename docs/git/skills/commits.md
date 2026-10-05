# Skill — Conventional Commits

Toda mensagem de commit segue [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/) e é escrita **inteiramente em inglês**.

## Formato

```
<type>(<scope>): <description>

<body>

<footer>
```

- **type** — obrigatório, da tabela abaixo.
- **scope** — opcional, área afetada em kebab-case (`auth`, `lesson-plan`, `navigation`, `deps`).
- **description** — obrigatória. Modo imperativo, minúscula, sem ponto final, cabeçalho inteiro com até 72 caracteres.
- **body** — opcional. Explica o **porquê** e o que muda de comportamento, não repete o diff. Linhas de até 72 caracteres, separado do cabeçalho por uma linha em branco.
- **footer** — opcional. `BREAKING CHANGE: …`, `Closes #123`, `Refs #123`, co-autoria.

## Tipos

| Tipo | Uso |
|---|---|
| `feat` | Nova funcionalidade para o usuário |
| `fix` | Correção de bug |
| `docs` | Somente documentação |
| `style` | Formatação, sem mudança de lógica |
| `refactor` | Mudança de código que não corrige bug nem adiciona funcionalidade |
| `perf` | Melhoria de performance |
| `test` | Adição ou correção de testes |
| `build` | Sistema de build ou dependências |
| `ci` | Configuração de CI |
| `chore` | Manutenção que não toca em `src` nem em testes |
| `revert` | Reverte um commit anterior |

## Breaking changes

Use `!` depois do tipo/escopo **e** o rodapé `BREAKING CHANGE:`:

```
feat(api)!: require auth token on lesson plan endpoints

BREAKING CHANGE: unauthenticated requests now return 401.
```

## Como escrever a mensagem

1. Leia a mudança real antes de escrever:
   ```bash
   git status --short
   git diff --stat
   git diff            # e `git diff --staged` se já houver algo em stage
   ```
2. Escolha o tipo pelo **efeito** da mudança, não pelo arquivo tocado.
3. Escreva a descrição completando a frase *"If applied, this commit will …"*.
4. Adicione corpo quando o motivo não for óbvio pelo cabeçalho.
5. Se o diff misturar mudanças sem relação (ex.: uma feature e uma correção independente), faça **um commit por mudança lógica**, adicionando os arquivos de cada uma separadamente. No `/git`, um commit único só é correto quando tudo pertence à mesma mudança.

## Idioma

Inglês em tudo: tipo, escopo, descrição, corpo e rodapé. Sem português, mesmo que o histórico antigo ou o pedido do usuário esteja em português — traduza a intenção.

| ❌ | ✅ |
|---|---|
| `feat: adiciona tela de login` | `feat(auth): add login screen` |
| `fix: corrigido bug` | `fix(session): refresh token before it expires` |
| `Update files` | `chore(deps): bump expo to 57.0.16` |
| `feat: Added new button.` | `feat(ui): add primary button component` |

## Executar o commit

Use heredoc para preservar as quebras de linha:

```bash
git add -A
git commit -F - <<'EOF'
feat(lesson-plan): add offline cache for lesson plans

Persist the last fetched lesson plans so the list still renders
without a network connection.

Closes #42
EOF
```

Antes do `git add -A`, confira no `git status` que não há segredos nem artefatos de build (ver [regras](../rules.md)). Nunca use `--no-verify` nem `--amend` em commit já publicado.
