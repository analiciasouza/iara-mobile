# Tokens do app IARA

Fonte: PDF de design, página 2 ("Identidade visual"). ⚠️ = lido de imagem ou ausente do design: **a confirmar**, não estimar.

Só o tema claro existe. Os nomes de token abaixo são proposta (em inglês, semânticos); aplicar conforme a skill `design-tokens`.

## Cores

| Token proposto | Valor | Uso no design |
|---|---|---|
| `primary-dark` | `#134E4A` | Cabeçalho curvo, títulos, balões da IARA, dia atual na agenda |
| `primary` | `#0D9488` | Botão principal, aba ativa, links de ação |
| `surface-mint` | ⚠️ "Verde claro", sem hex no PDF | Cards de aula, destaques, dias da semana na agenda |
| `surface-form` | `#F2F3FF` | Fundo de campos e blocos de formulário |
| `destructive` | ⚠️ "Laranja/vermelho", sem hex no PDF | Cancelar aula, excluir, "Sair", erros |
| `background` | ⚠️ branco aparente | Fundo das telas |
| `on-primary` | ⚠️ branco aparente | Texto sobre `primary` e `primary-dark` |
| `text` / `text-secondary` | ⚠️ não especificados | Texto principal e de apoio |

### Chips de status do plano

| Estado no design | Cor | Status da API |
|---|---|---|
| "Concluído" | verde ⚠️ | `COMPLETED` |
| "Em Andamento" | amarelo ⚠️ | `PENDING` e `PROCESSING` |
| "Erro ao Processar" | vermelho ⚠️ | `FAILED` |

O percentual do design ("100%", "40%") não existe na API: ver `screens.md`.

### Outras cores vistas só em imagem ⚠️

- Contadores da Home com números em três cores diferentes.
- Bloco "6 Aulas" da Agenda em azul.
- Círculos coloridos dos ícones nos cards de plano.
- Logotipo: estrela colorida e nome "IARA" em azul-marinho (usar o arquivo de imagem do logotipo, não redesenhar).

## Tipografia ⚠️

O PDF não informa família, tamanhos, pesos nem altura de linha do app. Tudo a confirmar no Figma.

Estado do código hoje, que **não** é decisão de design:

- `tailwind.config.js` declara `Spline Sans` como fonte `display`, mas nenhum arquivo de fonte é carregado.
- `src/components/themed-text.tsx` traz os tamanhos do template do Expo.

Até a confirmação, usar a fonte do sistema e os estilos existentes de `themed-text`, sem criar escala nova.

## Raios

| Elemento | Valor |
|---|---|
| Botão principal | Pílula (raio total) |
| Chips de filtro e de status | Pílula ⚠️ |
| Cards, campos, modais | ⚠️ arredondados, valor não especificado |
| Borda inferior do cabeçalho | Curva — ver `layout.md` ⚠️ |

## Espaçamento ⚠️

O design não publica escala de espaçamento. Usar a escala que já existe em `src/constants/theme.ts` (`Spacing`: 2, 4, 8, 16, 24, 32, 64) e não introduzir valor fora dela sem confirmar.

## Dimensões de referência

- Frame do protótipo: iPhone, **402 × 874 px**. É referência de proporção, não largura fixa: o layout é fluido e respeita a área segura.
- Área de toque mínima: 44 × 44pt (skill `native-accessibility`).

## Ícones

Traço fino e consistente: casa, livro, calendário, planta/lótus e pessoa na barra de abas; seta de voltar, lápis, lixeira, olho, sino, lupa, corrente (vínculo), mais (+) nas ações. ⚠️ Biblioteca de ícones não definida: o projeto tem `expo-symbols` instalado; qualquer outra é dependência nova e exige autorização.
