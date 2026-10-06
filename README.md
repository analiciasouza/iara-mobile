# professores-ia-mobile

Aplicativo do professor do projeto IARA, em React Native com Expo e TypeScript. O app não tem regra de negócio: exibe, coleta entrada e chama a API do backend, que fica em repositório próprio.

Este documento explica como instalar, configurar e rodar o projeto. É para quem vai desenvolver neste repositório.

## 1. Estado atual

O repositório está no esqueleto inicial: as rotas `(auth)/login` e `(app)/index` existem e exibem uma tela provisória ("Tela em construção."). As telas do design, a camada de API, a sessão e as notificações ainda não foram implementadas. As pendências estão em [`TODO.md`](./TODO.md).

## 2. Pré-requisitos

- [bun](https://bun.sh), o único gerenciador de pacotes do projeto.
- Para abrir o app: um emulador Android, um simulador iOS ou um celular físico.

## 3. Instalação

```bash
bun install
```

## 4. Configuração

Copie o arquivo de exemplo e ajuste a URL da API:

```bash
cp .env.example .env
```

| Variável | Conteúdo |
|---|---|
| `EXPO_PUBLIC_API_BASE_URL` | URL base da API, terminada em `/api/v1` |

- Em celular físico, use o IP da máquina na rede local: `localhost` aponta para o próprio aparelho. No emulador Android use `http://10.0.2.2:8000/api/v1`; no simulador iOS, `http://localhost:8000/api/v1`.
- Variáveis `EXPO_PUBLIC_*` vão para o bundle e são públicas. Nunca coloque segredo nelas.
- O `.env` é ignorado pelo git.

## 5. Como rodar

```bash
bun run start
```

## 6. Scripts

| Script | Comando | Para quê |
|---|---|---|
| `bun run start` | `expo start` | Inicia o servidor de desenvolvimento |
| `bun run android` | `expo start --android` | Inicia e abre no Android |
| `bun run ios` | `expo start --ios` | Inicia e abre no iOS |
| `bun run web` | `expo start --web` | Inicia e abre no navegador |
| `bun run lint` | `biome check .` | Lint e formatação |
| `bun run typecheck` | `tsc --noEmit` | Checagem de tipos |
| `bun run test` | `jest` | Testes |
| `bun run test:coverage` | `jest --coverage` | Testes com cobertura; falha se um arquivo de `src/` ficar abaixo de 90% |
| `bun run gen:api` | `openapi-typescript ... -o src/api/types.gen.ts` | Gera os tipos da API a partir do schema OpenAPI; exige o backend rodando em `http://localhost:8000` |

`src/api/types.gen.ts` é gerado: não edite à mão.

## 7. Verificações antes de entregar

```bash
bun run lint
bun run typecheck
bun run test:coverage
```

As três precisam passar (definição de pronto, [`CLAUDE.md`](./CLAUDE.md) §9). O CI roda as mesmas verificações em todo pull request: ver [`docs/ci.md`](./docs/ci.md).

## 8. Documentação

| Documento | Conteúdo |
|---|---|
| [`CLAUDE.md`](./CLAUDE.md) | Regras de desenvolvimento |
| [`docs/architecture/architecture-mobile.md`](./docs/architecture/architecture-mobile.md) | Arquitetura do app |
| [`docs/architecture/architecture-core.md`](./docs/architecture/architecture-core.md) | Arquitetura geral do produto |
| [`docs/ci.md`](./docs/ci.md) | Gate de qualidade do CI |
| [`docs/git-workflow.md`](./docs/git-workflow.md) | Regras de git e GitHub |
| [`docs/documentation-guidelines.md`](./docs/documentation-guidelines.md) | Regras de documentação |
| [`TODO.md`](./TODO.md) | Pendências |
