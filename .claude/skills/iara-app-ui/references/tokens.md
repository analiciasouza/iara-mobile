# Tokens do app IARA

Fonte: PDF de design, página 2 ("Identidade visual"), e `src/constants/theme.ts`. ⚠️ = ausente do design ou ainda não definido: **a confirmar**, não estimar.

Só o tema claro existe. Os tokens ficam em `src/constants/theme.ts` e são espelhados em `tailwind.config.js`; `src/constants/theme.test.ts` confere que os dois concordam. Em caso de diferença entre esta referência e `theme.ts`, vale `theme.ts`. Aplicar conforme a skill `design-tokens`.

## Cores

Origem de cada valor:

- **PDF** — hex documentado na página 2 do PDF.
- **Confirmado** — valor confirmado pela usuária; a data está na coluna.
- **Ajustado** — valor escurecido em relação ao design para atingir o contraste, confirmado pela usuária em 8 de outubro de 2026 (ver [Contraste](#contraste)).
- **Medido** — lido pixel a pixel nas imagens das telas do PDF; ainda não confirmado no Figma.

| Token | Valor | Origem | Uso no design |
|---|---|---|---|
| `primary-dark` | `#134E4A` | PDF | Cabeçalho curvo, títulos, balões da IARA, dia atual na agenda |
| `primary` | `#0B7F75` | Ajustado (o PDF documenta `#0D9488`) | Botão principal, links de ação |
| `surface-form` | `#F2F3FF` | PDF | Fundo dos blocos de formulário e do cartão dos modais |
| `surface-mint` | `#72CCC5` | Confirmado em 6 de outubro de 2026 | "Verde claro": cards de aula, destaques, dias da semana na agenda |
| `destructive` | `#FD5E34` | Confirmado em 6 de outubro de 2026 | "Laranja": cancelar aula, excluir, "Sair" |
| `status-error` | `#FD5E34` | Confirmado em 6 de outubro de 2026 | Chip "Erro ao Processar" |
| `neutral` | `#535757` | Medido; confirmado em 8 de outubro de 2026 | Botão cinza "Cancelar" do modal |
| `border` | `#E0E0E0` | Medido; confirmado em 8 de outubro de 2026 | Borda dos campos e linha do topo da barra de abas |
| `scrim` | `#131B2E80` | Confirmado em 8 de outubro de 2026 | Película atrás dos modais: é `text` a 50% de opacidade, a única cor translúcida |
| `status-success` | `#8DB485` | Medido | Chip "Concluído" |
| `status-warning` | `#FCCF67` | Medido | Chip "Em Andamento" |
| `background` | `#FFFFFF` | Medido | Fundo das telas |
| `on-primary` | `#FFFFFF` | Medido | Texto sobre `primary` e `primary-dark` |
| `text` | `#131B2E` | Medido | Texto principal |
| `text-muted` | `#6B6880` | Ajustado (medido no PDF: `#B6B3C2`) | Texto de apoio, placeholder |
| `counter-1`, `counter-2`, `counter-3` | `#FCBD36`, `#3525CD`, `#E11D48` | Medido | Números dos contadores da Home. ⚠️ O que cada contador conta não está definido |
| `accent` | `#17A4B2` | Medido; uso na aba ativa confirmado em 8 de outubro de 2026 | Círculo da aba ativa na barra de abas; chip de filtro selecionado ("Todos") |
| `surface-input` | `#F5F5F5` | Medido | Fundo dos campos nas telas de login e recuperação de senha |
| `surface-teal` | `#C7E6E3` | Medido | Fundo do ícone no topo de "Ative os lembretes" |
| `chip-neutral` | `#E2E7FF` | Medido | Chip de filtro não selecionado ("História", "Sociologia") |
| `chip-tag` | `#C5E8EB` | Medido | Etiqueta de categoria nos cards de Bem-Estar ("Saúde mental") |
| `error` | `#BA1A1A` | Medido | Texto "Cancelar" em "Nova senha"; asterisco de obrigatório e mensagem de erro dos campos |
| `link` | `#464F9D` | Medido | Link "Esqueci minha senha" |
| `bubble` | `#343435` | Medido | Balão de fala da IARA em "Criar Plano com IARA" |
| `info` | `#0A6BB0` | Medido | Bloco "6 Aulas" da Agenda |

O uso listado é o elemento em que a cor foi medida; antes de aplicar o token em outro elemento, confira a tela no PDF.

Usos que o design não desenhou e o app adotou de forma provisória ⚠️ (`TODO.md` 2.19): `border` como cor do `Skeleton` e `status-warning` como fundo do aviso sem conexão.

### Chips de status do plano

| Estado no design | Token | Status da API |
|---|---|---|
| "Concluído" | `status-success` | `COMPLETED` |
| "Em Andamento" | `status-warning` | `PENDING` e `PROCESSING` |
| "Erro ao Processar" | `status-error` | `FAILED` |

O percentual do design ("100%", "40%") não existe na API: ver `screens.md`.

### Contraste

Medido pela fórmula do WCAG 2.x e registrado em `TODO.md` 2.17. Mínimos: 4,5:1 para texto e 3:1 para ícone.

Ajustes confirmados pela usuária em 8 de outubro de 2026. O app **diverge do PDF de propósito** nestas duas cores:

| Par | Antes | Depois |
|---|---|---|
| `text-muted` sobre branco | `#B6B3C2`: 2,06:1 | `#6B6880`: 5,36:1 |
| `text-muted` sobre `surface-form` | `#B6B3C2`: 1,86:1 | `#6B6880`: 4,86:1 |
| Branco sobre `primary` | `#0D9488`: 3,74:1 | `#0B7F75`: 4,88:1 |

Outros pares medidos:

| Par | Contraste | Situação |
|---|---|---|
| Branco sobre `destructive` (`#FD5E34`) | 3,08:1 | Abaixo de 4,5:1; **sem troca**, por decisão da usuária |
| Texto `destructive` sobre branco | Abaixo de 4,5:1 | Sem troca, pela mesma decisão |
| Ícone branco sobre `accent` (aba ativa) | 3,00:1 | No limite exigido para ícone |
| Texto branco sobre `accent` (chip de filtro do PDF) | 3,00:1 | Reprova para texto; o `Chip` usa `text` ⚠️ (`TODO.md` 2.20) |
| Texto `text` sobre `accent` | 5,71:1 | Usado no chip de filtro selecionado |
| Borda `border` sobre branco | Cerca de 1,3:1 | ⚠️ Baixo como contorno de campo (`TODO.md` 2.20) |

Não troque cor por conta própria: par novo abaixo do mínimo vira pendência.

### Cores sem token ⚠️

- Círculos coloridos dos ícones nos cards de plano.
- Logotipo: estrela colorida e nome "IARA" em azul-marinho (usar o arquivo de imagem do logotipo, `assets/images/iara-logo.png`, com as versões `@2x` e `@3x`; não redesenhar).

## Tipografia

Família **Albert Sans**, confirmada pela usuária.

| Estilo | Classe de tamanho | Classe de família | Tamanho / altura de linha | Origem |
|---|---|---|---|---|
| `header-title` | `text-header-title` | `font-sans-medium` | 20 / 20 | Figma: peso 500, altura de linha 100%, espaçamento entre letras -0,41%, alinhado à direita |
| `title` | `text-title` | `font-sans-semibold` | 18 / 24 | Estimado no PDF |
| `body` | `text-body` | `font-sans` | 16 / 24 | Estimado no PDF |
| `button` | `text-button` | `font-sans-semibold` | 16 / 20 | Estimado no PDF |
| `label` | `text-label` | `font-sans-medium` | 14 / 20 | Estimado no PDF |
| `input` | `text-input` | `font-sans` | 14 / 20 | Estimado no PDF |
| `caption` | `text-caption` | `font-sans` | 12 / 16 | Estimado no PDF |

- **Estimado no PDF**: o tamanho foi estimado pela altura das letras nas telas do PDF, calibrada no título de 20px; a altura de linha é proposta. A usuária confirmou os seis estilos em 8 de outubro de 2026, mas eles **não vêm do Figma** (`TODO.md` 2.3).
- ⚠️ Estilo fora desta tabela não existe: a confirmar. Não criar tamanho novo por estimativa.
- Só `header-title` tem espaçamento entre letras (-0,082px, que é 20 × -0,41%).
- A classe de tamanho não aplica a família: use as duas juntas, como em `font-sans-medium text-header-title`. Os pares estão em `TextStyles`, em `theme.ts`.
- A fonte vem de `@expo-google-fonts/albert-sans` e é carregada no layout raiz (`src/app/_layout.tsx`) a partir de `src/constants/fonts.ts`. Se o carregamento falhar, o app abre com a fonte do sistema.
- Em React Native cada peso é uma família. Use a classe da família e **não** some `font-medium`/`font-bold` do Tailwind, que pode gerar negrito sintético no Android.

| Token | Classe | Família carregada |
|---|---|---|
| `sans` | `font-sans` | `AlbertSans_400Regular` |
| `sans-medium` | `font-sans-medium` | `AlbertSans_500Medium` |
| `sans-semibold` | `font-sans-semibold` | `AlbertSans_600SemiBold` |
| `sans-bold` | `font-sans-bold` | `AlbertSans_700Bold` |

## Raios

Medidos no PDF e confirmados pela usuária em 8 de outubro de 2026. Grupo `Radius` de `theme.ts`.

| Token | Classe | Valor | Elemento |
|---|---|---|---|
| `field` | `rounded-field` | 8 | Caixa dos campos |
| `card` | `rounded-card` | 12 | Card, bloco de formulário e modal |
| `full` | `rounded-full` | 9999 | Pílula: botão, chip e círculo da aba ativa |

A borda inferior do cabeçalho não é raio: é uma curva em SVG (ver `layout.md`).

## Tamanhos

Grupo `Sizes` de `theme.ts`, medido no PDF e confirmado em 8 de outubro de 2026. No Tailwind entram só nas chaves de dimensão (`h-`, `w-`, `min-h-`, `min-w-`, `size-`), não em margem e padding.

| Token | Valor | Uso |
|---|---|---|
| `field` | 44 | Altura mínima da caixa do campo |
| `button` | 48 | Altura mínima do botão |
| `tab-bar` | 64 | Altura da barra de abas, sem a área segura |
| `tab-indicator` | 44 | Círculo da aba ativa |
| `icon` | 24 | Ícone |
| `header` | 88 | Altura do cabeçalho no centro, abaixo da área segura |
| `header-curve` | 20 | Profundidade da curva do cabeçalho (no PDF, de 17 a 27) |
| `touch` | 44 | Área de toque mínima (skill `native-accessibility`); não é tamanho de componente |
| `logo-width` | 207 | Largura do logotipo nas telas de autenticação |
| `logo-height` | 63 | Altura do logotipo nas telas de autenticação |

⚠️ `logo-width` e `logo-height` não foram medidos no PDF nem confirmados: são o tamanho do export 1x do arquivo do logotipo, a confirmar (`TODO.md` 2.22).

Botão e campo usam altura **mínima**, para o texto não ser cortado com a fonte ampliada do sistema.

## Espaçamento

O design não publica escala de espaçamento. Vale a de `src/constants/theme.ts`, mantida sem alteração em 8 de outubro de 2026 (`Spacing`: 2, 4, 8, 16, 24, 32, 64; no Tailwind, `half`, `one`, `two`, `three`, `four`, `five`, `six`). Não introduza valor fora dela sem confirmar.

- Margem lateral das telas: 32 (`px-five`).
- ⚠️ Espaçamento vertical entre a curva do cabeçalho e o conteúdo: não definido (`TODO.md` 2.21).

## Dimensões de referência

Frame do protótipo: iPhone, **402 × 874 px**. É referência de proporção, não largura fixa: o layout é fluido e respeita a área segura.

## Ícones

Biblioteca **Lucide** (`lucide-react-native`), desenhada com `react-native-svg`, por decisão da usuária em 8 de outubro de 2026.

- **Um import por ícone**: `import Bell from "lucide-react-native/icons/bell"`. O import pela raiz do pacote levaria todos os ícones para o bundle; da raiz, só o tipo `LucideIcon`.
- Tamanho `Sizes.icon` (24) e cor por token: `Colors[...]` de `theme.ts`, passada na prop `color`.
- Ícone novo: confira que o arquivo existe em `lucide-react-native/icons/`. A lixeira é `trash` (não existe `trash-2`).
- ⚠️ O Lucide não tem lótus: a aba Bem-Estar usa `sprout` (`TODO.md` 2.20).
- ⚠️ No `ConfirmModal` o ícone do PDF é maior que 24, e não há token para esse tamanho.

Ícones em uso:

| Onde | Ícones |
|---|---|
| Barra de abas | `house`, `notebook-text`, `calendar-days`, `sprout`, `user-round` |
| Cabeçalho | `arrow-left` |
| Campos | `eye`, `eye-off`, `chevron-down`, `check`, `calendar-days`, `clock` |
| Aviso sem conexão | `wifi-off` |

O design mostra ainda lápis, lixeira, sino, lupa, corrente (vínculo) e mais (+) nas ações: o ícone de cada um é escolhido quando a tela for implementada.
