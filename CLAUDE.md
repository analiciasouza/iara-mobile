# Regras de desenvolvimento — iara-mobile

App mobile em Expo + React Native + TypeScript, com NativeWind, Biome e bun.

## Índice de docs

| Documento | Conteúdo |
|---|---|
| [`docs/architecture/architecture-mobile.md`](./docs/architecture/architecture-mobile.md) | Arquitetura do app: navegação, camadas, API, sessão, cache, testes |
| [`docs/architecture/architecture-core.md`](./docs/architecture/architecture-core.md) | Arquitetura geral do produto e decisões |
| [`docs/git-workflow.md`](./docs/git-workflow.md) | Regras de git e GitHub |
| [`docs/documentation-guidelines.md`](./docs/documentation-guidelines.md) | Regras de documentação |
| [`docs/claude-code-agents-guide.md`](./docs/claude-code-agents-guide.md) | Como criar agentes e skills do Claude Code |
| [`docs/cursor-agents-guide.md`](./docs/cursor-agents-guide.md) | Como criar rule, command e subagente do Cursor |
| [`docs/ci.md`](./docs/ci.md) | Gate de CI: job e passos, cobertura por arquivo, proteção de branch |
| [`TODO.md`](./TODO.md) | Pendências: ajustes na API, decisões de design a confirmar, ambiente; fases de implementação do app |
| `docs/design/IARA design app e gerenciador web.pdf` | Design do app (páginas 1 a 11); resumido na skill `iara-app-ui` |

O time usa Claude Code e Cursor neste repositório. `AGENTS.md` (raiz) é o espelho deste arquivo no formato que o Cursor carrega nativamente — mesmas regras não negociáveis; mantenha os dois em sincronia quando uma mudar.

Leia a arquitetura antes de qualquer decisão estrutural (pastas, camadas, bibliotecas, sessão, cache). Código do app em `src/` segue `docs/architecture/architecture-mobile.md` e é delegado ao agente `mobile`; operações de git seguem `docs/git-workflow.md` e são delegadas ao agente `git`; documentação segue `docs/documentation-guidelines.md` e é delegada ao agente `docs`.

## 1. Idioma

| O quê | Idioma |
|---|---|
| Código: pastas, arquivos, variáveis, funções, tipos, componentes, nomes de teste | **Inglês** |
| Comentários no código | **pt-BR** |
| Arquivos `.md` e toda a documentação do projeto | **pt-BR** |
| Texto exibido ao usuário: telas, rótulos, mensagens de erro, rótulos de acessibilidade | **pt-BR** |
| Códigos de erro (`code`), logs e mensagens internas de exceção | **Inglês** |
| Commits, branches, título e descrição de PR | **Inglês** (ver `docs/git-workflow.md`) |

Erro mostrado ao cliente é sempre em pt-BR, específico e acionável. Nunca exiba ao usuário mensagem técnica crua (stack trace, `code`, texto de exceção em inglês).

## 2. Clean code

- Nomes que revelam intenção; sem abreviações obscuras nem nomes genéricos (`data`, `handle`, `tmp`).
- Funções pequenas, com uma responsabilidade e um nível de abstração.
- Sem duplicação: extraia quando a mesma regra aparecer pela segunda vez.
- Retorno antecipado em vez de aninhamento profundo.
- Sem números e strings mágicos: use constantes nomeadas.
- Sem código morto: nada de código comentado, `console.log` esquecido ou import sem uso.
- Arquivos em `kebab-case`; componentes exportados em `PascalCase`.

## 3. Comentários

- Em pt-BR, precisos e só quando necessários.
- Comente o **porquê**: decisão não óbvia, restrição externa, armadilha conhecida. O **o quê** fica a cargo do código; se ele precisa de comentário para ser entendido, reescreva o código.
- Não comente o óbvio, não narre a mudança ("agora usa X", "corrigido") e não deixe comentário desatualizado.
- `TODO` só com contexto: o que falta e por quê.

## 4. Arquivos `.md`

Resumo de [`docs/documentation-guidelines.md`](./docs/documentation-guidelines.md), que é a fonte da verdade:

- Em pt-BR.
- **Máximo de 300 linhas por arquivo**, exceto documentos de tomada de decisão (arquitetura, ADRs).
- Se outro arquivo precisar passar de 300 linhas, **avise o usuário antes** e aguarde a decisão.
- Não crie `.md` que ninguém pediu.

## 5. Testes e cobertura

**Todo arquivo de código novo nasce com testes e com no mínimo 90% de cobertura.**

1. Ao criar um arquivo em `src/`, crie o teste junto, ao lado dele: `nome.test.ts` ou `nome.test.tsx`. Exceção: arquivo de rota em `src/app/` tem o teste em `src/__tests__/app/`, porque o Expo Router trata todo `.tsx` de `src/app/` como rota.
2. Rode a bateria de testes com cobertura antes de considerar a tarefa concluída.
3. O mínimo de 90% vale **para o arquivo novo, individualmente**, em linhas, branches, funções e statements. Média global alta não compensa arquivo abaixo do mínimo.
4. Rigor: cubra caminho feliz, caminhos de erro e casos de borda. Teste comportamento, não detalhe de implementação. Todo teste tem asserção significativa.
5. É proibido atingir o número por atalho: `istanbul ignore`, `.skip`, `.only`, teste sem asserção, reduzir o limite ou excluir o arquivo da cobertura.
6. Ao alterar um arquivo existente, a cobertura dele não pode cair, e a mudança de comportamento vem com teste.
7. Se não for possível chegar a 90%, **pare e avise o usuário** com o número obtido e o motivo. Não declare a tarefa concluída.

Ficam fora da exigência apenas arquivos sem lógica executável: tipos puros, arquivos gerados (`types.gen.ts`), configuração e assets.

Esta regra é mais rígida que a §12 de `architecture-mobile.md`, que prioriza testes só onde há lógica. Em caso de conflito, vale esta.

Ferramenta: Jest com o preset `jest-expo` e Testing Library. `bun run test` roda os testes; `bun run test:coverage` mede a cobertura e falha se algum arquivo de `src/` coberto por teste ficar abaixo de 90%. Nunca informe um percentual que não foi medido.

## 6. TypeScript e API

- `strict` ligado. Sem `any`, `as any`, `@ts-ignore` ou `@ts-expect-error`; se for inevitável, justifique em comentário na mesma linha.
- Tipos da API são **gerados** do schema OpenAPI (`types.gen.ts`). Nunca edite esse arquivo à mão nem escreva tipo de API manualmente.
- O app não tem regra de negócio: exibe, coleta entrada e chama a API.

## 7. Segurança

- Token só em `expo-secure-store`, nunca em `AsyncStorage`.
- Variáveis `EXPO_PUBLIC_*` são públicas: nunca coloque segredo nelas.
- Não registre em log token, senha ou dado pessoal.

## 8. Dependências

- Gerenciador único: **bun**. Pacotes do Expo entram com `bunx expo install`.
- Não adicione, remova nem atualize dependência sem aprovação do usuário. Diga qual é e por quê.

## 9. Definição de pronto

Uma tarefa só está concluída quando:

1. `bunx biome check .` passa;
2. `bunx tsc --noEmit` passa;
3. `bun run test:coverage` passa, com a cobertura da seção 5 atingida.

- Não enfraqueça a verificação para ela passar: sem `biome-ignore` sem motivo escrito, sem afrouxar `tsconfig.json` ou `biome.json`.
- Relate com precisão: o que foi feito, o que foi verificado e o que **não** pôde ser verificado. Nunca descreva como testado algo que não foi executado.
- Mantenha o escopo: não refatore nem reformate o que a tarefa não pediu.
