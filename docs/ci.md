# CI — Gate de qualidade

Descreve o que o workflow de CI verifica em cada pull request, como a cobertura de testes é medida e o que ainda precisa ser configurado no GitHub para o gate bloquear o merge. Vale para quem abre ou revisa PR neste repositório.

## 1. O que o gate faz e quando roda

O workflow `CI` está em [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) e roda em todo `pull_request` cuja base é `develop` ou `main`. O gate é o mesmo para as duas branches; não existe branch `homolog` neste repositório (o papel de cada branch está em [`git-workflow.md`](./git-workflow.md)).

- Verifica formatação e lint, tipos e testes com cobertura.
- Não faz build nativo nem EAS Build: são só verificações rápidas. O job tem limite de 15 minutos.
- Um push novo no mesmo PR cancela a execução anterior.

O workflow sozinho **não impede o merge**. O bloqueio depende da proteção de branch da §6, que ainda está pendente.

## 2. Job e passos

| Job | Passos |
|---|---|
| `quality` | 1. Checkout do repositório (`actions/checkout`) |
| | 2. Setup do bun (`oven-sh/setup-bun`) |
| | 3. `bun install --frozen-lockfile` — instala as dependências sem alterar o lockfile |
| | 4. `bunx biome ci .` — lint e formatação |
| | 5. `bunx expo customize tsconfig.json` — gera o `expo-env.d.ts` |
| | 6. `bun run typecheck` — executa `tsc --noEmit` |
| | 7. `bun run test:coverage` — executa `jest --coverage` |

O passo 5 existe porque o `expo-env.d.ts` é ignorado pelo git e declara os módulos `*.css`. Sem ele, o `tsc` falha nos imports de CSS.

O job roda em `ubuntu-latest` e falha no primeiro passo que falhar.

## 3. Cobertura

O mínimo é de **90% em statements, branches, functions e lines, aplicado por arquivo** de `src/`. As regras de teste e cobertura estão na [§5 do `CLAUDE.md`](../CLAUDE.md#5-testes-e-cobertura); esta seção só explica como o limite é aplicado.

| Chave do `jest` no `package.json` | Efeito |
|---|---|
| `coverageThreshold` | A chave do limite é o glob `./src/**/*.{ts,tsx}`. Com um glob, o Jest aplica o limite a cada arquivo que casa com ele, e não à média. |
| `collectCoverageFrom` | Todo arquivo `.ts` e `.tsx` de `src/` entra na medição, inclusive os que nenhum teste importa. |

Consequências:

- Arquivo novo sem teste conta como 0% e reprova o gate.
- Média global alta não compensa um arquivo abaixo do mínimo.
- O limite fica no [`package.json`](../package.json), não no workflow. Rodar `bun run test:coverage` na máquina e no CI falha da mesma forma.

## 4. O que fica fora da medição

| Padrão | Motivo |
|---|---|
| `src/**/*.test.ts`, `src/**/*.test.tsx` | É o próprio teste. |
| `*.gen.ts` | Tipos gerados do schema OpenAPI, sem lógica escrita à mão. |
| `*.d.ts` | Só declarações de tipo. |
| `node_modules` | Código de terceiros. |

Arquivos fora de `src/` não entram porque `collectCoverageFrom` só cobre `src/`. É o caso das configurações da raiz (`babel.config.js`, `metro.config.js`, `tailwind.config.js`) e de `assets/`.

## 5. Como rodar localmente

Os mesmos passos do job, na ordem, a partir da raiz do repositório:

```bash
bun install --frozen-lockfile
bunx biome ci .
bunx expo customize tsconfig.json
bun run typecheck
bun run test:coverage
```

## 6. Proteção de branch

> **Estado: PENDENTE.** Configuração manual no GitHub, ainda não aplicada. Enquanto ela não for feita, um PR com o check `quality` reprovado continua podendo ser mesclado.

Repita o passo a passo para `develop` e para `main`, em **Settings → Branches** (ou em **Rulesets**):

1. Crie uma regra de proteção para a branch.
2. Exija pull request antes do merge.
3. Marque **Require status checks to pass before merging**.
4. Adicione `quality` como check obrigatório. É o nome do job; ele só aparece na busca depois de o workflow ter rodado pelo menos uma vez em um PR.
5. Marque **Require branches to be up to date before merging**.
6. Não permita bypass: a regra vale também para administradores.

## 7. Estado atual

- O template inicial do Expo foi removido de `src/`, e os arquivos que entram na medição têm teste. O motivo que fazia o gate reprovar qualquer PR (nenhum arquivo de teste) não existe mais.
- Testes de arquivo de rota ficam em `src/__tests__/app/`, e não ao lado, porque o Expo Router trata todo `.tsx` de `src/app/` como rota. Os demais testes ficam ao lado do arquivo testado.
- Nos testes, o import de `.css` é trocado por um módulo vazio (`moduleNameMapper` do `jest` no `package.json`, apontando para `jest/css-stub.js`).
- **Pendente:** a proteção de branch da §6. Sem ela, o resultado do gate é só informativo.
