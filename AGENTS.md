# AGENTS.md

Equivalente deste `CLAUDE.md` para o Cursor — mesmo repositório, mesma regra, no formato que o Cursor carrega automaticamente na raiz do projeto (sem frontmatter). Se este arquivo e `CLAUDE.md` divergirem em algum ponto, é bug de sincronização — corrija os dois, nunca escolha um lado.

## Leia primeiro

`CLAUDE.md` por completo, antes de qualquer tarefa — é a fonte de verdade operacional deste repositório (idioma, clean code, cobertura de teste, TypeScript/API, segurança, dependências, definição de pronto). Este arquivo só repete o que precisa sobreviver mesmo que `CLAUDE.md` não seja aberto.

## Regras não negociáveis (resumo — detalhe em `CLAUDE.md`)

1. Código em inglês; comentário e texto de tela em pt-BR; erro mostrado ao usuário nunca é mensagem técnica crua.
2. Todo arquivo novo em `src/` nasce com teste ao lado, cobertura mínima de 90% por arquivo (não é média global) — sem atalho (`.skip`, `.only`, `istanbul ignore`, reduzir limite).
3. `strict` do TypeScript ligado — sem `any`, `as any`, `@ts-ignore`, `@ts-expect-error` sem justificativa em comentário.
4. Tipos da API são gerados (`types.gen.ts`) — nunca editar à mão nem escrever tipo de API manualmente.
5. O app não tem regra de negócio: exibe, coleta entrada e chama a API.
6. Token só em `expo-secure-store`, nunca em `AsyncStorage`; `EXPO_PUBLIC_*` é público — nunca segredo ali; nunca logar token, senha ou dado pessoal.
7. Gerenciador de pacote único: `bun` (pacote do Expo via `bunx expo install`) — nunca adicionar/remover/atualizar dependência sem aprovação do usuário.
8. Tarefa só está concluída com `bunx biome check .`, `bunx tsc --noEmit` e `bun run test:coverage` passando de verdade — nunca relatar como testado algo que não foi executado.

## Mapa de documentação

Mesmo índice de `CLAUDE.md`: `docs/architecture/architecture-mobile.md`, `docs/architecture/architecture-core.md`, `docs/git-workflow.md`, `docs/documentation-guidelines.md`, `docs/ci.md`, `TODO.md`. Para o mecanismo específico do Cursor (`.cursor/rules`, `.cursor/commands`, `.cursor/agents`), ver [`docs/cursor-agents-guide.md`](docs/cursor-agents-guide.md).
