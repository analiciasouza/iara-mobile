# Componentes recorrentes do app IARA

Fonte: PDF de design, páginas 2 a 11, e o código em `src/components/`. Os nomes são em inglês e `PascalCase` (arquivo em `kebab-case`). ⚠️ = a confirmar. Em caso de diferença entre esta referência e o código, vale o código.

Primitivos ficam em `src/components/ui/`; componentes de layout e de domínio em `src/components/`. Bloco visual que aparece pela segunda vez vira componente; variação visual vira `variant`, não componente novo.

## Situação

| Grupo | Situação |
|---|---|
| Primitivos, estados de tela, `TabBar`, `CurvedHeader` e `Screen` | **Existem** desde a Fase 2 (8 de outubro de 2026), todos com teste ao lado |
| `AuthScreen`, `FormAlert` e `TextLink` | **Existem** desde a Fase 3 (10 de outubro de 2026), todos com teste ao lado |
| `HomeHeader` e os componentes de domínio | **Planejados**: nenhum existe ainda |

Nada disto foi visto em aparelho ou emulador: os componentes só rodaram no Jest (`TODO.md` 5.19 e 5.25). As pendências de design de cada um estão em `TODO.md` 2.19 a 2.22.

## Primitivos (`src/components/ui/`)

| Componente | Arquivo | Props principais | O que faz |
|---|---|---|---|
| `Button` | `button.tsx` | `label`, `onPress`, `variant`, `disabled`, `loading` | Pílula de altura mínima `button`, na largura do contêiner. `variant`: `primary` (padrão), `outline`, `destructive`, `destructive-outline` ("Sair"), `neutral` (cinza, "Cancelar" do modal) e `text` (só texto, em `primary`). `loading` troca o rótulo pelo indicador de progresso e bloqueia o toque |
| `IconButton` | `icon-button.tsx` | `icon`, `accessibilityLabel` (obrigatório), `onPress`, `color`, `disabled` | Só ícone, de 24px, com área de toque de 44pt. `color` é um token de cor (padrão `text`) |
| `TextField` | `text-field.tsx` | `label`, `required`, `optional`, `error`, `variant`, `trailing`, `ref` e as props de `TextInput` | Rótulo acima, caixa e mensagem de erro abaixo. `variant`: `outlined` (padrão; fundo branco com borda `border`, para blocos `surface-form`) e `filled` (fundo `surface-input`, das telas de autenticação) |
| `PasswordField` | `password-field.tsx` | As de `TextField`, menos `secureTextEntry` e `trailing` | `TextField` com olho para mostrar e ocultar a senha; sem maiúscula automática nem corretor |
| `SelectField` | `select-field.tsx` | `label`, `required`, `optional`, `error`, `options` (`{ label, value }`), `value` (ou `null`), `onChange`, `placeholder`, `disabled` | Caixa com `chevron-down`; abre a lista de opções em cartão centralizado, com marca de seleção |
| `DateField` | `date-field.tsx` | `label`, `required`, `optional`, `error`, `value` (`Date` ou `null`), `onChange`, `placeholder`, `disabled` | Caixa com ícone de calendário que abre o seletor **nativo** de data. Mostra o valor com `localShortDate` |
| `TimeField` | `time-field.tsx` | As mesmas de `DateField` | Caixa com ícone de relógio que abre o seletor nativo de hora. Mostra o valor com `localShortTime` |
| `Chip` | `chip.tsx` | `variant` e `label`; `filter` pede `selected` e `onPress`; `status` pede `tone` | Pílula pequena. `filter`: selecionável (`chip-neutral`, ou `accent` quando selecionado); `status`: `tone` `success`, `warning` ou `error`; `tag`: categoria (`chip-tag`). O texto é sempre `text` |
| `ConfirmModal` | `confirm-modal.tsx` | `visible`, `title`, `message`, `icon`, `iconColor`, `primaryAction`, `secondaryAction`, `onRequestClose` | Cartão centralizado com ícone opcional, título, texto e ações. `primaryAction` aceita `variant` `primary` ou `destructive` e `loading`; `secondaryAction` é sempre `neutral` |
| `EmptyState` | `empty-state.tsx` | `message`, `action` (`{ label, onPress }`) | Mensagem centralizada e ação opcional |
| `SectionTitle` | `section-title.tsx` | `title` | Título de bloco, no estilo `title`, com papel de cabeçalho |
| `FormAlert` | `form-alert.tsx` | `message`, `tone` | Mensagem sobre o formulário inteiro, com papel de alerta e anúncio ao leitor de tela. `tone`: `error` (padrão, cor `error`) ou `success` (cor `primary-dark`). Visual provisório, só texto ⚠️ |
| `TextLink` | `text-link.tsx` | `label`, `onPress`, `tone`, `role`, `icon`, `centered`, `disabled` | Ação em forma de texto, sem caixa, com altura mínima de toque. `tone`: `link` (padrão) ou `error`; `role`: `link` (padrão, leva a outra tela) ou `button` (age na própria tela); `icon` é um ícone Lucide decorativo antes do texto; `centered` ocupa a largura do contêiner com o texto centralizado |
| `PlaceholderScreen` | `placeholder-screen.tsx` | `title` | Tela provisória ("Tela em construção.") das rotas ainda não implementadas |

`DateField` e `TimeField` entregam uma `Date` com os campos do relógio local. A conversão para UTC é de `src/lib/dates.ts`, feita por quem envia à API.

### Estados de tela

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `LoadingState` | `loading-state.tsx` | `label` (padrão "Carregando"), `children` | Estado de carregando com um único anúncio acessível. Sem `children`, mostra três `Skeleton` em bloco |
| `Skeleton` | `skeleton.tsx` | `shape`: `block` (padrão) ou `line` | Bloco estático que guarda o lugar do conteúdo; usar dentro de `LoadingState` |
| `ErrorState` | `error-state.tsx` | `message`, `onRetry` (obrigatório), `retryLabel` (padrão "Tentar novamente"), `retrying` | Mensagem de erro e botão de nova tentativa |
| `OfflineNotice` | `offline-notice.tsx` | Nenhuma | Aviso fixo de que o conteúdo pode estar desatualizado e de que criar ou editar exige conexão |

Apoio a esses estados, fora de `components/`:

- `src/lib/api-error-message.ts` — `apiErrorMessage(error)` é o único ponto que transforma um erro em texto de tela. A mensagem do backend tem precedência; sem ela, vale o texto do app para o `code`. O `message` de `ErrorState` vem daqui.
- `src/hooks/use-is-online.ts` — `useIsOnline()` lê a rede do `onlineManager` do TanStack Query; estado desconhecido conta como online. A tela decide quando mostrar o `OfflineNotice`.
- `src/hooks/use-ios-announcement.ts` — anuncia no leitor de tela do iOS uma mensagem que apareceu sem ação do usuário.

### Internos

Base de outros primitivos. Tela não importa estes arquivos direto.

| Arquivo | Exporta | Quem usa |
|---|---|---|
| `field-shell.tsx` | `FieldShell` (rótulo, asterisco, "(opcional)" e erro), `FIELD_BOX_CLASS` (caixa `outlined` e `filled`) e `fieldAccessibilityProps` | `TextField`, `SelectField`, `DateTimeField` |
| `modal-card.tsx` | `ModalCard`: cartão `surface-form` centralizado sobre a película `scrim`; `onBackdropPress` opcional fecha ao tocar fora | `ConfirmModal`, lista do `SelectField`, seletor de data e hora no iOS |
| `date-time-field.tsx` | `DateTimeField`: campo que abre o seletor nativo (`@react-native-community/datetimepicker`). No Android é o diálogo do sistema; no iOS, a roda dentro de um `ModalCard` com "Confirmar" e "Cancelar" | `DateField`, `TimeField` |

### Limites conhecidos

- Desabilitado, pressionado, foco e erro na caixa do campo **não mudam a aparência**: o design não os define. Esses estados só mudam o comportamento e o estado de acessibilidade ⚠️.
- `Skeleton` usa a cor `border`, não tem animação e tem alturas emprestadas do espaçamento; `OfflineNotice` usa fundo `status-warning`. O design não desenhou carregando, erro nem sem conexão ⚠️.
- `SelectField` não tem como limpar a seleção de um campo opcional, e a lista aberta não foi desenhada ⚠️.
- `Button` `text` só existe em `primary`; o PDF tem botões de texto em `error`, `destructive` e `link` ⚠️.
- `ConfirmModal` usa ícone de 24px (o PDF mostra maior) e não tem sombra nos botões ⚠️.

## Layout (`src/components/`)

| Componente | Arquivo | Situação | Descrição |
|---|---|---|---|
| `TabBar` | `tab-bar.tsx` | Existe | Cinco abas só com ícones, círculo `accent` na ativa. Recebe `state` e `navigation` da prop `tabBar` de `Tabs` |
| `CurvedHeader` | `curved-header.tsx` | Existe | Cabeçalho `primary-dark` de borda curva. Props: `title`, `onBackPress` (sem ela, a seta não aparece) e `children`, exibido abaixo da linha do título |
| `Screen` | `screen.tsx` | Existe | Moldura de tela. Props: `header`, `scrollable` (padrão `true`) e `children`. Trata área segura, rolagem e teclado |
| `AuthScreen` | `auth-screen.tsx` | Existe | Moldura das telas de autenticação, sobre o `Screen`: fundo branco, sem cabeçalho curvo nem barra de abas, com a barra de status escura. Props: `showLogo` (padrão `false`; o logotipo é a imagem `assets/images/iara-logo.png`, em `Image` do `react-native` com papel de imagem e rótulo acessível "IARA", no tamanho `logo-width` x `logo-height`; usado em Login e "Esqueceu a senha?"), `onBackPress` (sem ela, a linha "Voltar" não aparece) e `children` |
| `ComponentShowcase` | `component-showcase.tsx` | Provisório | Vitrine dos componentes da Fase 2, exibida na aba Perfil, com o botão provisório "Sair" (props `onSignOutPress` e `isSigningOut`). Sai na Fase 9 (`TODO.md` 5.18); não reutilizar |
| `HomeHeader` | — | Planejado | Variante da aba Início: saudação, sino e contadores |

Medidas e comportamento de `TabBar`, `CurvedHeader` e `Screen` estão em [`layout.md`](./layout.md).

## Domínio (`src/components/`) — planejados

| Componente | Descrição | Dados |
|---|---|---|
| `CounterTile` | Cartão com número grande e rótulo | Início — ver `screens.md` |
| `LessonPlanCard` | Ícone em círculo, título, "disciplina • turma", seta ou menu (⋮), linha inferior com status | `LessonPlan` |
| `PlanStatusBadge` | `Chip` de status do plano | `LessonPlan.status` |
| `LessonCard` | Card `surface-mint`: disciplina, turma/sala, chip de tema, dia e horário | `Lesson` |
| `ActivityItem` | Ícone, título, "aula – turma", horário, marcador de concluída, seta | `Activity` |
| `ChatBubble` | Balão `primary-dark` com a fala da IARA | Criar plano |
| `AnswerCard` | Cartão de resposta com rótulo, valor e lápis para editar | Criar plano |
| `WeekStrip` | Sete dias da semana em pílulas `surface-mint`, dia atual em `primary-dark` | Agenda |
| `WellbeingCard` | Imagem, chip de categoria, título, resumo e "Leia Mais" | Início ("Cuide-se"), Bem-Estar |
| `MediaRow` | Linha com ícone e rótulo de uma mídia ("Vídeo", "Material de apoio – PDF") | Detalhe de bem-estar |
| `HistoryItem` | Card `surface-mint` com título, tipo, data de criação, olho e lixeira | Perfil |
| `SettingsRow` | Ícone, rótulo e seta ou valor à direita | Configurações |

`lesson-card.tsx`, `activity-item.tsx` e `plan-status-badge.tsx` são os nomes previstos em `architecture-mobile.md` §2.

## Regras

1. Cor, raio e espaçamento só por token (skill `design-tokens`).
2. Todo componente interativo cumpre a skill `native-accessibility`: papel, rótulo, estado e 44pt.
3. Componente não busca dado: recebe por `props`. Quem chama a API é o hook da tela (skill `mobile-api-layer`).
4. Componente não formata data: recebe o texto pronto ou usa `src/lib/dates.ts`.
5. Componente que o design não mostra não é criado por antecipação.
6. Ícone vem do Lucide, um import por ícone (`lucide-react-native/icons/<nome>`): ver `tokens.md`.
