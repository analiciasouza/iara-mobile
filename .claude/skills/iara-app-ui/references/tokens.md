# Tokens do app IARA

Fonte: PDF de design, página 2 ("Identidade visual"), e `src/constants/theme.ts`. ⚠️ = ausente do design ou ainda não definido: **a confirmar**, não estimar.

Só o tema claro existe. Os tokens ficam em `src/constants/theme.ts` e são espelhados em `tailwind.config.js`; `src/constants/theme.test.ts` confere que os dois concordam. Em caso de diferença entre esta referência e `theme.ts`, vale `theme.ts`. Aplicar conforme a skill `design-tokens`.

## Cores

Origem de cada valor:

- **PDF** — hex documentado na página 2 do PDF.
- **Confirmado** — valor confirmado pela usuária em 6 de outubro de 2026.
- **Medido** — lido pixel a pixel nas imagens das telas do PDF; ainda não confirmado no Figma.

| Token | Valor | Origem | Uso no design |
|---|---|---|---|
| `primary-dark` | `#134E4A` | PDF | Cabeçalho curvo, títulos, balões da IARA, dia atual na agenda |
| `primary` | `#0D9488` | PDF | Botão principal, aba ativa, links de ação |
| `surface-form` | `#F2F3FF` | PDF | Fundo de campos e blocos de formulário |
| `surface-mint` | `#72CCC5` | Confirmado | "Verde claro": cards de aula, destaques, dias da semana na agenda |
| `destructive` | `#FD5E34` | Confirmado | "Laranja": cancelar aula, excluir, "Sair" |
| `status-error` | `#FD5E34` | Confirmado | Chip "Erro ao Processar" |
| `status-success` | `#8DB485` | Medido | Chip "Concluído" |
| `status-warning` | `#FCCF67` | Medido | Chip "Em Andamento" |
| `background` | `#FFFFFF` | Medido | Fundo das telas |
| `on-primary` | `#FFFFFF` | Medido | Texto sobre `primary` e `primary-dark` |
| `text` | `#131B2E` | Medido | Texto principal |
| `text-muted` | `#B6B3C2` | Medido | Texto de apoio |
| `counter-1`, `counter-2`, `counter-3` | `#FCBD36`, `#3525CD`, `#E11D48` | Medido | Números dos contadores da Home. ⚠️ O que cada contador conta não está definido |
| `accent` | `#17A4B2` | Medido | Círculo da aba ativa na barra de abas; chip de filtro selecionado ("Todos") |
| `surface-input` | `#F5F5F5` | Medido | Fundo dos campos nas telas de login e recuperação de senha |
| `surface-teal` | `#C7E6E3` | Medido | Fundo do ícone no topo de "Ative os lembretes" |
| `chip-neutral` | `#E2E7FF` | Medido | Chip de filtro não selecionado ("História", "Sociologia") |
| `chip-tag` | `#C5E8EB` | Medido | Etiqueta de categoria nos cards de Bem-Estar ("Saúde mental") |
| `error` | `#BA1A1A` | Medido | Texto "Cancelar" em "Nova senha" |
| `link` | `#464F9D` | Medido | Link "Esqueci minha senha" |
| `bubble` | `#343435` | Medido | Balão de fala da IARA em "Criar Plano com IARA" |
| `info` | `#0A6BB0` | Medido | Bloco "6 Aulas" da Agenda |

O uso listado é o elemento em que a cor foi medida; antes de aplicar o token em outro elemento, confira a tela no PDF.

### Chips de status do plano

| Estado no design | Token | Status da API |
|---|---|---|
| "Concluído" | `status-success` | `COMPLETED` |
| "Em Andamento" | `status-warning` | `PENDING` e `PROCESSING` |
| "Erro ao Processar" | `status-error` | `FAILED` |

O percentual do design ("100%", "40%") não existe na API: ver `screens.md`.

### Contraste ⚠️

`text-muted` sobre branco e branco sobre `primary` parecem ficar abaixo de 4,5:1. É estimativa, não medida com ferramenta; está registrado como pendência de design (`TODO.md` 2.17). Não troque a cor por conta própria.

### Cores sem token ⚠️

- Bloco "6 Aulas" da Agenda em azul.
- Círculos coloridos dos ícones nos cards de plano.
- Logotipo: estrela colorida e nome "IARA" em azul-marinho (usar o arquivo de imagem do logotipo, não redesenhar).

## Tipografia

Família **Albert Sans**, confirmada pela usuária (valores do Figma).

| Estilo | Peso | Tamanho | Altura de linha | Espaçamento entre letras | Alinhamento |
|---|---|---|---|---|---|
| Título do cabeçalho | 500 (Medium) | 20px | 100% | -0,41% | Direita |

- ⚠️ Os demais tamanhos e pesos não foram informados: a confirmar no Figma. Não criar escala nova por estimativa.
- A fonte vem de `@expo-google-fonts/albert-sans` e é carregada no layout raiz (`src/app/_layout.tsx`) a partir de `src/constants/fonts.ts`. Se o carregamento falhar, o app abre com a fonte do sistema.
- Em React Native cada peso é uma família. Use a classe da família e **não** some `font-medium`/`font-bold` do Tailwind, que pode gerar negrito sintético no Android.

| Token | Classe | Família carregada |
|---|---|---|
| `sans` | `font-sans` | `AlbertSans_400Regular` |
| `sans-medium` | `font-sans-medium` | `AlbertSans_500Medium` |
| `sans-semibold` | `font-sans-semibold` | `AlbertSans_600SemiBold` |
| `sans-bold` | `font-sans-bold` | `AlbertSans_700Bold` |

Título do cabeçalho: `font-sans-medium text-header-title`, mais `text-right` no layout.

## Raios

| Elemento | Valor |
|---|---|
| Botão principal | Pílula (raio total) — `Radius.full` em `theme.ts`, `rounded-full` no Tailwind |
| Chips de filtro e de status | Pílula ⚠️ |
| Cards, campos, modais | ⚠️ arredondados, valor não especificado |
| Borda inferior do cabeçalho | Curva — ver `layout.md` ⚠️ |

## Espaçamento ⚠️

O design não publica escala de espaçamento. Usar a escala que já existe em `src/constants/theme.ts` (`Spacing`: 2, 4, 8, 16, 24, 32, 64; no Tailwind, `half`, `one`, `two`, `three`, `four`, `five`, `six`) e não introduzir valor fora dela sem confirmar.

## Dimensões de referência

- Frame do protótipo: iPhone, **402 × 874 px**. É referência de proporção, não largura fixa: o layout é fluido e respeita a área segura.
- Área de toque mínima: 44 × 44pt (skill `native-accessibility`).

## Ícones

Traço fino e consistente: casa, livro, calendário, planta/lótus e pessoa na barra de abas; seta de voltar, lápis, lixeira, olho, sino, lupa, corrente (vínculo), mais (+) nas ações. ⚠️ Biblioteca de ícones não definida: o projeto tem `expo-symbols` instalado; qualquer outra é dependência nova e exige autorização.
