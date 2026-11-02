# Componentes recorrentes do app IARA

Fonte: PDF de design, páginas 2 a 11, e o código em `src/components/`. Os nomes são em inglês e `PascalCase` (arquivo em `kebab-case`). ⚠️ = a confirmar. Em caso de diferença entre esta referência e o código, vale o código.

Primitivos ficam em `src/components/ui/`; componentes de layout e de domínio em `src/components/`. Bloco visual que aparece pela segunda vez vira componente; variação visual vira `variant`, não componente novo.

## Situação

| Grupo | Situação |
|---|---|
| Primitivos, estados de tela, `TabBar`, `CurvedHeader` e `Screen` | **Existem** desde a Fase 2 (8 de outubro de 2026), todos com teste ao lado |
| `AuthScreen`, `FormAlert` e `TextLink` | **Existem** desde a Fase 3 (10 de outubro de 2026), todos com teste ao lado |
| `QueryStateView` e os componentes de Bem-Estar (`WellbeingCover`, `WellbeingCard`, `FeaturedWellbeingCard`, `MediaRow`, `WellbeingAttachmentList`, `MarkdownText`, `VideoPlayer` e `PdfPreviewCard`) | **Existem** desde a Fase 4 (10 de outubro de 2026), todos com teste ao lado |
| `ActionMenu` e os componentes de Planos de Aula (`PlanStatusBadge`, `LessonPlanCard`, `LessonPlansIntro`, `ShortcutLink`, `LessonPlanFilters`, `ChatBubble`, `AnswerCard` e `LessonPlanGenerationStatus`) | **Existem** desde a Fase 5 (11 de outubro de 2026), todos com teste ao lado |
| `LessonCard`, `LessonForm`, `FormSection`, `DateSelector`, `OptionListModal`, `ReadOnlyField`, a variante `filled` do `IconButton` e a prop `emptyMessage` do `SelectField` | **Existem** desde a Fase 6 (13 de outubro de 2026), todos com teste ao lado |
| `ActivityItem`, `ActivityForm`, o `title` opcional do `FormSection` e a prop `labelHidden` dos campos | **Existem** desde a Fase 7 (15 de outubro de 2026), todos com teste ao lado |
| `WeekStrip`, `WeekLessonsSummary`, o hook `useCanWrite`, o campo `disabled` das ações de `ConfirmModal` e dos itens de `ActionMenu` e a prop `isRetryDisabled` de `LessonPlanGenerationStatus` | **Existem** desde a Fase 8 (15 de outubro de 2026), todos com teste ao lado |
| `Avatar`, `HomeHeader`, `CounterTile`, `RecentLessonPlanItem`, `NotificationsModal`, `HistoryItem`, `SettingsRow`, `LessonPlanDeleteModal`, o hook `useLessonPlanDeletion`, o `title` opcional do `CurvedHeader`, a prop `showOfflineNotice` do `QueryStateView` e a variante `inverse` do `Button` | **Existem** desde a Fase 9 (16 de outubro de 2026), todos com teste ao lado; mesclados na `develop` pelo PR #13 (`56b76bc`) |
| `LessonPlanContent` e a retirada de `fileCount` do `LessonPlanCard` | **Existem** desde a Fase 11 (24 de outubro de 2026, commit `0fbffcf`), com teste ao lado |
| `PasswordRuleChecklist`, a prop `photoUrl` de `Avatar` e `HomeHeader` e as props de paginação e estado do `NotificationsModal` | **Existem** desde a Fase 11 (24 de outubro de 2026, commit `5988fca`), com teste ao lado |

Os componentes só rodaram no Jest (`TODO.md` 5.19, 5.25, 5.29, 5.32, 5.35, 5.38, 5.41 e 5.45): os das fases 4 a 9 não foram vistos em aparelho nem em emulador. As pendências de design de cada um estão em `TODO.md` 2.19 a 2.23 e, para os das fases 5 a 9, em 2.24, 2.26, 2.27, 2.28 e 5.44.

## Primitivos (`src/components/ui/`)

| Componente | Arquivo | Props principais | O que faz |
|---|---|---|---|
| `Button` | `button.tsx` | `label`, `onPress`, `variant`, `disabled`, `loading` | Pílula de altura mínima `button`, na largura do contêiner. `variant`: `primary` (padrão), `outline`, `destructive`, `destructive-outline` ("Sair"), `neutral` (cinza, "Cancelar" do modal), `inverse` (Fase 9: pílula branca, fundo `background`, com texto `primary-dark`, para o cabeçalho `primary-dark`, como "Configurações" em Meu Perfil) e `text` (só texto, em `primary`). `loading` troca o rótulo pelo indicador de progresso e bloqueia o toque |
| `IconButton` | `icon-button.tsx` | `icon`, `accessibilityLabel` (obrigatório), `onPress`, `variant`, `color`, `disabled` | Só ícone, de 24px, com área de toque de 44pt. `variant`: `plain` (padrão, só o ícone) ou `filled` (círculo `primary`, do "+" e do lápis das telas de aula). `color` é um token de cor (padrão `text` no `plain` e `on-primary` no `filled`) |
| `TextField` | `text-field.tsx` | `label`, `required`, `optional`, `error`, `variant`, `trailing`, `ref` e as props de `TextInput` | Rótulo acima, caixa e mensagem de erro abaixo. `variant`: `outlined` (padrão; fundo branco com borda `border`, para blocos `surface-form`) e `filled` (fundo `surface-input`, das telas de autenticação) |
| `PasswordField` | `password-field.tsx` | As de `TextField`, menos `secureTextEntry` e `trailing` | `TextField` com olho para mostrar e ocultar a senha; sem maiúscula automática nem corretor |
| `SelectField` | `select-field.tsx` | `label`, `required`, `optional`, `error`, `options` (`{ label, value }`), `value` (ou `null`), `onChange`, `placeholder`, `disabled`, `emptyMessage` | Caixa com `chevron-down`; abre a lista de opções em cartão centralizado (`OptionListModal`), com marca de seleção. `emptyMessage` é o que a lista aberta diz quando não há opção |
| `OptionListModal` | `option-list-modal.tsx` | `visible`, `label`, `title`, `options` (`{ label, value }`), `value` (ou `null`), `onSelect`, `onRequestClose`, `emptyMessage` | Lista de escolha única em cartão centralizado (`ModalCard`), com a marca na opção escolhida; fecha ao tocar fora, e a escolha não fecha a lista sozinha. `label` é o nome lido pelo leitor de tela; `title`, o título visível, para a lista aberta por um botão e não por um campo ("Trocar Plano"). Visual provisório ⚠️ |
| `ReadOnlyField` | `read-only-field.tsx` | `label`, `value`, `icon` | Dado exibido na forma de um campo, sem edição, lido como um item só ("rótulo: valor"). `icon` é um ícone Lucide decorativo no fim da caixa, na cor `link`. Usado em Dados da aula |
| `DateField` | `date-field.tsx` | `label`, `required`, `optional`, `error`, `value` (`Date` ou `null`), `onChange`, `placeholder`, `disabled`, `labelHidden` | Caixa com ícone de calendário que abre o seletor **nativo** de data. Mostra o valor com `localShortDate`. `labelHidden` esconde o rótulo visível quando um título acima já nomeia o grupo ("Data e horário"); o leitor de tela continua ouvindo o `label` |
| `TimeField` | `time-field.tsx` | As mesmas de `DateField` | Caixa com ícone de relógio que abre o seletor nativo de hora. Mostra o valor com `localShortTime` |
| `Chip` | `chip.tsx` | `variant` e `label`; `filter` pede `selected` e `onPress`; `status` pede `tone` | Pílula pequena. `filter`: selecionável (`chip-neutral`, ou `accent` quando selecionado); `status`: `tone` `success`, `warning` ou `error`; `tag`: categoria (`chip-tag`). O texto é sempre `text` |
| `ConfirmModal` | `confirm-modal.tsx` | `visible`, `title`, `message`, `icon`, `iconColor`, `primaryAction`, `secondaryAction`, `onRequestClose` | Cartão centralizado com ícone opcional, título, texto e ações. `primaryAction` aceita `variant` `primary` ou `destructive`, `loading` e `disabled` (ação que não pode ser feita agora, como gravar sem conexão); `secondaryAction` é sempre `neutral` |
| `ActionMenu` | `action-menu.tsx` | `visible`, `title`, `items` (`{ label, icon, onPress, disabled }`), `onRequestClose` | Menu de ações de um item de lista, aberto pelo botão (⋮), em cartão centralizado (`ModalCard`) que fecha ao tocar fora. `title` diz de que item são as ações; cada item tem papel `menuitem`, ícone decorativo e altura mínima de toque; o item `disabled` fica no menu sem aceitar toque. Visual provisório: o menu aberto não foi desenhado ⚠️ (`TODO.md` 2.8) |
| `EmptyState` | `empty-state.tsx` | `message`, `action` (`{ label, onPress }`) | Mensagem centralizada e ação opcional |
| `SectionTitle` | `section-title.tsx` | `title` | Título de bloco, no estilo `title`, com papel de cabeçalho |
| `FormAlert` | `form-alert.tsx` | `message`, `tone` | Mensagem sobre o formulário inteiro, com papel de alerta e anúncio ao leitor de tela. `tone`: `error` (padrão, cor `error`) ou `success` (cor `primary-dark`). Visual provisório, só texto ⚠️ |
| `TextLink` | `text-link.tsx` | `label`, `accessibilityLabel`, `onPress`, `tone`, `role`, `icon`, `centered`, `disabled` | Ação em forma de texto, sem caixa, com altura mínima de toque. `accessibilityLabel` é o nome lido pelo leitor de tela quando o texto sozinho não diz o destino (padrão: o próprio `label`). `tone`: `link` (padrão) ou `error`; `role`: `link` (padrão, leva a outra tela) ou `button` (age na própria tela); `icon` é um ícone Lucide decorativo antes do texto; `centered` ocupa a largura do contêiner com o texto centralizado |
| `TextLinkAffordance` | `text-link.tsx` | `label` | Mesmo aspecto do `TextLink`, sem `Pressable`: só visual, para dentro de um contêiner tocável, sem aninhar tocáveis, como o "Leia Mais" do `WellbeingCard` |
| `Avatar` | `avatar.tsx` | `initials`, `photoUrl` (ou `null`, padrão) | Círculo do tamanho `touch`. Com `photoUrl` (o `photo` de `GET /auth/me/`, desde a Fase 11, commit `5988fca`), mostra a foto com `expo-image`, em `cover`; sem foto, ou se ela não carregar (a URL que falhou não é tentada de novo até mudar), fundo `surface-teal` com as iniciais em `primary-dark` (estilo `label`) e, com `initials` vazio, o ícone `user-round`. Fica fora da árvore de acessibilidade, porque o nome aparece ao lado. O desenho sem foto é provisório ⚠️ (`TODO.md` 1.1). As iniciais vêm de `nameInitials`, em `src/lib/person-name.ts` |
| `PlaceholderScreen` | `placeholder-screen.tsx` | `title` | Tela provisória ("Tela em construção.") das rotas ainda não implementadas. Desde a Fase 9 nenhuma rota o usa (`TODO.md` 5.43) |

`DateField` e `TimeField` entregam uma `Date` com os campos do relógio local. A conversão para UTC é de `src/lib/dates.ts`, feita por quem envia à API.

### Estados de tela

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `LoadingState` | `loading-state.tsx` | `label` (padrão "Carregando"), `children` | Estado de carregando com um único anúncio acessível. Sem `children`, mostra três `Skeleton` em bloco |
| `Skeleton` | `skeleton.tsx` | `shape`: `block` (padrão) ou `line` | Bloco estático que guarda o lugar do conteúdo; usar dentro de `LoadingState` |
| `ErrorState` | `error-state.tsx` | `message`, `onRetry` (obrigatório), `retryLabel` (padrão "Tentar novamente"), `retrying` | Mensagem de erro e botão de nova tentativa |
| `OfflineNotice` | `offline-notice.tsx` | Nenhuma | Aviso fixo de que o conteúdo pode estar desatualizado e de que criar ou editar exige conexão |

Quem escolhe entre esses estados em uma tela que depende do servidor, em `src/components/`:

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `QueryStateView` | `query-state-view.tsx` | `state` (o `QueryScreenState` de `useQueryScreenState`), `loadingLabel`, `skeleton`, `showOfflineNotice`, `children` | Desenha `LoadingState` (com `skeleton`, se informado), `ErrorState` com nova tentativa, ou `children`, precedido do `OfflineNotice` quando o conteúdo vem do cache. `showOfflineNotice` (padrão `true`, Fase 9) em `false` omite o aviso, para a tela com vários blocos mostrar um aviso só, acima de todos, como o Início. O estado vazio é da tela |

Apoio a esses estados, fora de `components/`:

- `src/hooks/use-query-screen-state.ts` — `useQueryScreenState(queries)` recebe as buscas da tela e devolve `loading`, `error` (com `message`, `retry` e `isRetrying`) ou `ready` (com `isOffline`). Dado em cache sempre vence: erro ou falta de rede só tomam a tela quando falta o dado de alguma busca.
- `src/lib/api-error-message.ts` — `apiErrorMessage(error)` é o único ponto que transforma um erro em texto de tela. A mensagem do backend tem precedência; sem ela, vale o texto do app para o `code`. O `message` de `ErrorState` vem daqui. `OFFLINE_MESSAGE` é o texto da tela sem rede e sem cache.
- `src/hooks/use-is-online.ts` — `useIsOnline()` lê a rede do `onlineManager` do TanStack Query; estado desconhecido conta como online. A tela decide quando mostrar o `OfflineNotice`.
- `src/hooks/use-can-write.ts` — `useCanWrite()` diz se a tela pode oferecer as ações que gravam no servidor (criar, editar, excluir, vincular, cancelar). Não há fila de escrita offline: sem rede, a tela desabilita essas ações e mantém os campos editáveis. Hoje devolve o mesmo que `useIsOnline()`. Usado por `LessonForm`, `ActivityForm` e pelas telas das fases 5 a 7 (ver `screens.md`).
- `src/hooks/use-ios-announcement.ts` — anuncia no leitor de tela do iOS uma mensagem que apareceu sem ação do usuário.
- `src/hooks/use-go-back.ts` — `useGoBack(fallback)` devolve a ação da seta de voltar do `CurvedHeader`: volta à tela anterior ou, quando não há (tela aberta direto por um link), vai para a rota `fallback`.
- `src/hooks/use-lesson-plan-deletion.ts` — `useLessonPlanDeletion()` (Fase 9, extraído de Planos de Aula) controla a exclusão de um plano a partir de uma lista e devolve `planToDelete` (o plano à espera de confirmação, ou `null`), `feedback` (`{ tone, message }` para o `FormAlert`: "Plano de aula excluído." ou o texto de `apiErrorMessage`), `isDeleting`, `askToDelete(plan)`, `cancelDeletion()` (não fecha com a exclusão em andamento) e `confirmDeletion(plan)` (`DELETE /lesson-plans/{id}/` por `useDeleteLessonPlan`). Usado por Planos de Aula e pelo Histórico de Meu Perfil, com o `LessonPlanDeleteModal`.

### Internos

Base de outros primitivos. Tela não importa estes arquivos direto.

| Arquivo | Exporta | Quem usa |
|---|---|---|
| `field-shell.tsx` | `FieldShell` (rótulo, asterisco, "(opcional)" e erro; `labelHidden` esconde o rótulo visível), `FIELD_BOX_CLASS` (caixa `outlined` e `filled`) e `fieldAccessibilityProps` | `TextField`, `SelectField`, `DateTimeField` |
| `modal-card.tsx` | `ModalCard`: cartão `surface-form` centralizado sobre a película `scrim`; `onBackdropPress` opcional fecha ao tocar fora | `ConfirmModal`, `ActionMenu`, `OptionListModal`, seletor de data e hora no iOS |
| `date-time-field.tsx` | `DateTimeField`: campo que abre o seletor nativo, pelo hook abaixo | `DateField`, `TimeField` |
| `native-date-time-picker.tsx` | Hook `useNativeDateTimePicker({ mode, title, value, onChange })`, que devolve `open` e `modal`: seletor nativo de data ou hora (`@react-native-community/datetimepicker`) para qualquer controle. No Android é o diálogo do sistema; no iOS, a roda dentro de um `ModalCard` com "Confirmar" e "Cancelar" | `DateTimeField`, `DateSelector` |

### Limites conhecidos

- Desabilitado, pressionado, foco e erro na caixa do campo **não mudam a aparência**: o design não os define. Esses estados só mudam o comportamento e o estado de acessibilidade ⚠️.
- `Skeleton` usa a cor `border`, não tem animação e tem alturas emprestadas do espaçamento; `OfflineNotice` usa fundo `status-warning`. O design não desenhou carregando, erro nem sem conexão ⚠️.
- `SelectField` não tem como limpar a seleção de um campo opcional, e a lista aberta não foi desenhada ⚠️. Na edição de aula, o plano só sai por "Desvincular", em Dados da aula (`TODO.md` 5.34).
- `Button` `text` só existe em `primary`; o PDF tem botões de texto em `error`, `destructive` e `link` ⚠️.
- `ConfirmModal` usa ícone de 24px (o PDF mostra maior) e não tem sombra nos botões ⚠️.

## Layout (`src/components/`)

| Componente | Arquivo | Situação | Descrição |
|---|---|---|---|
| `TabBar` | `tab-bar.tsx` | Existe | Cinco abas só com ícones, círculo `accent` na ativa. Recebe `state` e `navigation` da prop `tabBar` de `Tabs` |
| `CurvedHeader` | `curved-header.tsx` | Existe | Cabeçalho `primary-dark` de borda curva. Props: `title` (opcional desde a Fase 9), `onBackPress` (sem ela, a seta não aparece) e `children`, exibido abaixo da linha do título. Sem `title` e sem `onBackPress`, a linha do título não é desenhada e só aparece `children`, como no Início |
| `Screen` | `screen.tsx` | Existe | Moldura de tela. Props: `header`, `scrollable` (padrão `true`) e `children`. Trata área segura, rolagem e teclado |
| `AuthScreen` | `auth-screen.tsx` | Existe | Moldura das telas de autenticação, sobre o `Screen`: fundo branco, sem cabeçalho curvo nem barra de abas, com a barra de status escura. Props: `showLogo` (padrão `false`; o logotipo é a imagem `assets/images/iara-logo.png`, em `Image` do `react-native` com papel de imagem e rótulo acessível "IARA", no tamanho `logo-width` x `logo-height`; usado em Login e "Esqueceu a senha?"), `onBackPress` (sem ela, a linha "Voltar" não aparece) e `children` |
| `FormSection` | `form-section.tsx` | Existe | Bloco de formulário com título no estilo `body` e papel de cabeçalho. Props: `title` (opcional desde a Fase 7: sem ele, só o bloco, como no cadastro de atividade), `required` (asterisco no título, lido como "obrigatório"; marca o bloco inteiro, não cada campo), `boxed` (padrão `true`, cartão `surface-form`; `false` nas telas de detalhe) e `children` |
| `HomeHeader` | `home-header.tsx` | Existe | Cabeçalho do Início, sobre o `CurvedHeader` sem título nem seta. Props: `firstName` (vazio enquanto o usuário não chegou), `initials`, `photoUrl` (ou `null`, repassado ao `Avatar`, Fase 11), `onNotificationsPress` e `children` (o bloco de "Atividade do dia"). Mostra `Avatar`, a saudação "Olá, {firstName}!" (sem nome, "Olá!") com papel de cabeçalho, o sino (`IconButton` "Notificações", em `on-primary`) e o título "Atividade do dia" sobre `children`. Sem o e-mail abaixo da saudação, por decisão da usuária em 16 de outubro de 2026. Os contadores ficam inteiros dentro da parte verde, não sobre a curva, como no design ⚠️ (`TODO.md` 5.44) |

`ComponentShowcase` (`component-showcase.tsx`), a vitrine provisória da aba Perfil com o botão "Sair" das fases 2 e 3, foi removida na Fase 9 (`TODO.md` 5.18).

Medidas e comportamento de `TabBar`, `CurvedHeader` e `Screen` estão em [`layout.md`](./layout.md).

## Domínio (`src/components/`) — Bem-Estar, existem

Nenhum busca dado na API: a tela passa tudo por props. Páginas e tamanho do PDF vêm de `page_count` e `size_bytes` da mídia. A duração do vídeo é a exceção: `FeaturedWellbeingCard` e cada linha de vídeo de `WellbeingAttachmentList` a leem do próprio arquivo, com `useVideoDuration` (abaixo da tabela). Desde a Fase 11 (commits `dcf943e` e `d56c8ee`, 24 de outubro de 2026), `src/mocks/wellbeing-media.ts` não existe mais (`TODO.md` 5.26).

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `WellbeingCover` | `wellbeing-cover.tsx` | `imageUrl` (ou `null`), `description`, `tone`, `children` | Imagem em 16:9 com `expo-image`, de canto `rounded-card`. Sem imagem, ou se ela não carregar, mostra um espaço reservado com ícone (a falha é anunciada como "Imagem indisponível"). `description` é a legenda lida pelo leitor de tela; sem ela, a imagem é decorativa. `tone`: `neutral` (padrão, fundo `surface-input`) ou `contrast` (fundo `primary-dark`, para texto claro por cima). `children` é desenhado sobre a imagem |
| `WellbeingCard` | `wellbeing-card.tsx` | `title`, `categoryName` (ou `null`), `summary`, `imageUrl` (ou `null`), `onPress` | Card de "Tópicos de saúde mental": título, `WellbeingCover`, `Chip` `tag` da categoria, resumo e "Leia Mais", só visual (`TextLinkAffordance`). O card inteiro é um controle só (`Pressable`), com papel de link e nome "{título}, {categoria}, {resumo}, Leia Mais", omitindo o que está vazio. Resumo vazio e categoria `null` não são desenhados. Borda `border` no lugar da sombra do design ⚠️ |
| `FeaturedWellbeingCard` | `featured-wellbeing-card.tsx` | `title`, `categoryName` (ou `null`), `videoUrl` (ou `null`; substituiu `videoDurationLabel` na Fase 11), `imageUrl` (ou `null`), `onPress` | Conteúdo em destaque: `WellbeingCover` `contrast` com película `scrim` e, por cima, título, duração e `Chip` `tag`. O card inteiro é um controle só, com papel de link e nome "Conteúdo em destaque, …". A duração é lida de `videoUrl` por `useVideoDuration` e só aparece depois de conhecida; sem ela, o card fica sem a linha da duração. Não há rótulo de tipo depois da duração: a categoria fica só no chip (decisão da usuária em 24 de outubro de 2026). Sem `videoUrl`, some o círculo `accent` com o play ⚠️ |
| `MediaRow` | `media-row.tsx` | `icon`, `label`, `accessibilityLabel`, `onPress` | Linha de uma mídia, com ícone Lucide e rótulo em `primary-dark`, papel de link e altura mínima de toque. `accessibilityLabel` (padrão: o `label`) distingue duas mídias do mesmo tipo |
| `WellbeingAttachmentList` | `wellbeing-attachment-list.tsx` | `attachments` (`WellbeingMedia[]`, já em ordem), `onVideoPress`, `onPdfPress` | Bloco `chip-tag` do detalhe: um `MediaRow` por vídeo, "Vídeo – 5 min" depois que a duração é lida do arquivo (cada linha tem o próprio `useVideoDuration`) e só "Vídeo" até lá ou sem ela, e "Material de apoio – PDF" por PDF, com o `caption` no nome lido; imagem vira `WellbeingCover` com a legenda embaixo ⚠️ |
| `MarkdownText` | `markdown-text.tsx` | `source` | Desenha o markdown básico lido por `src/lib/markdown.ts`: parágrafos (`body`), títulos com papel de cabeçalho (`#` em `title`; de `##` em diante, `body` semibold), negrito, itálico e listas com marcador "•" ou numeradas. O que o leitor não cobre sai como texto simples (`TODO.md` 5.27) |
| `VideoPlayer` | `video-player.tsx` | `sourceUrl` | Player de `expo-video` em 16:9 sobre fundo `bubble`, com controles próprios: play `accent` no centro (fora da árvore de acessibilidade) e, na faixa `scrim` de baixo, play ou pausa, barra de progresso só de leitura e som. Mostra indicador enquanto carrega, `ErrorState` com nova tentativa se o vídeo falhar, e pausa quando a tela perde o foco. Sem tela cheia ⚠️ |
| `PdfPreviewCard` | `pdf-preview-card.tsx` | `name`, `pageCount` (ou `null`), `sizeBytes` (ou `null`) | Cartão `surface-teal` de "Material em PDF": ícone, nome, a linha de `pdfSummaryLabel` ("PDF – 8 páginas • 2,4 MB"; cada parte nula some, e sem as duas fica "PDF") e a miniatura ilustrativa (um ícone, não a página do arquivo) com a paginação "1/N", lida como "Página 1 de N", que some sem `pageCount`. O tamanho é formatado por `fileSizeLabel` (`src/lib/file-size.ts`, base 1000) ⚠️ |

`src/hooks/use-video-duration.ts` — `useVideoDuration(sourceUrl)` (Fase 11, commit `d56c8ee`) devolve a duração do vídeo em segundos, lida por um player de `expo-video` sem tela, mudo e parado, ou `null` enquanto não carrega, sem `sourceUrl`, sem rede ou com erro, sem nova tentativa. O player é liberado quando o componente sai da tela. O texto sai de `videoDurationLabel` (`src/lib/video-duration.ts`): "5 min", "45 s" ou "75 min". Usado por `FeaturedWellbeingCard` e `WellbeingAttachmentList` (`TODO.md` 1.6 e 5.53).

## Domínio (`src/components/`) — Planos de Aula, existem

Nenhum busca dado: a tela passa tudo por props. O percentual do chip vem de `lessonPlanProgressPercent`, regra do app em `src/lib/lesson-plan-progress.ts`, fixa por status (`TODO.md` 1.3); os chips de disciplina vêm de `mockedSubjectFilters`, em `src/mocks/lesson-plans.ts` (`TODO.md` 5.30). Desde a Fase 11, em 24 de outubro de 2026 (commit `0fbffcf`), o card não mostra a quantidade de arquivos. As diferenças em relação ao PDF estão em `TODO.md` 2.24.

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `PlanStatusBadge` | `plan-status-badge.tsx` | `status`, `progressPercent` (ou `null`) | `Chip` `status`: `PENDING` e `PROCESSING` → "Em Andamento" (`warning`), `COMPLETED` → "Concluído" (`success`), `FAILED` → "Erro ao Processar" (`error`). Com `progressPercent`, o rótulo ganha o percentual ("Concluído 100%") |
| `LessonPlanCard` | `lesson-plan-card.tsx` | `title`, `subject`, `grade`, `status`, `progressPercent` (ou `null`), `onMenuPress` | Card `surface-form` de "Meus Planos de Aula": ícone `notebook-text` sobre círculo `chip-neutral` (o mesmo em todo card ⚠️), título em até 2 linhas, "disciplina • turma", botão (⋮) lido como "Mais ações: {título}" e, abaixo de uma linha `border`, só o `PlanStatusBadge`, à direita (`TODO.md` 5.50). O card em si não é tocável |
| `LessonPlansIntro` | `lesson-plans-intro.tsx` | `onCreatePress`, `onLessonsPress`, `onActivitiesPress` | Topo de Planos de Aula: "Pronto para criar seu plano de aula?", `Button` `primary` "Criar Plano com IARA" (no design, `primary-dark` com ícone ⚠️) e os atalhos "Minhas aulas" e "Minhas atividades" |
| `ShortcutLink` | `shortcut-link.tsx` | `label`, `tone` (`primary`, padrão, ou `accent`), `onPress` | Pílula com seta, papel de link, para outra tela da mesma aba. Texto branco; sobre `accent` dá 3,00:1 ⚠️ (`TODO.md` 2.25) |
| `LessonPlanFilters` | `lesson-plan-filters.tsx` | `totalPlanCount`, `subjectFilters` (`{ subject, planCount }`), `selectedSubject` (`null` = "Todos"), `onSelectSubject`, `isSearchOpen`, `onToggleSearch`, `searchText`, `onChangeSearchText` | Cabeçalho de "Meus Planos de Aula": título, apoio, lupa ("Buscar plano de aula" / "Fechar busca") que abre um `TextField` de busca provisório ⚠️ e chips `filter` com a contagem ("Todos (N)", "{disciplina} (N)") |
| `ChatBubble` | `chat-bubble.tsx` | `message` | Balão `bubble`, com texto `on-primary`, da fala da IARA em "Criar Plano com IARA". Lido como "IARA: {mensagem}" |
| `AnswerCard` | `answer-card.tsx` | As de `TextField`, menos `variant`, `trailing` e `ref` | Resposta da conversa: `TextField` com placeholder "digite sua resposta" e lápis ("Editar: {pergunta}") que leva o cursor ao campo |
| `LessonPlanDeleteModal` | `lesson-plan-delete-modal.tsx` | `plan` (com `title`), `isDeleting`, `canDelete`, `onConfirm`, `onCancel` | Confirmação de exclusão de um plano (Fase 9, extraída de Planos de Aula), sobre o `ConfirmModal`: ícone `trash` em `destructive`, "Excluir este plano de aula?", "O plano “{título}” será excluído. Esta ação não pode ser desfeita.", "Excluir" (`destructive`, com `loading` = `isDeleting` e desabilitado sem `canDelete`) e "Cancelar". Usado por Planos de Aula e pelo Histórico, com o hook `useLessonPlanDeletion` |
| `LessonPlanGenerationStatus` | `lesson-plan-generation-status.tsx` | `status` (sem `COMPLETED`), `errorMessage`, `isTakingTooLong`, `onReload`, `isReloading`, `onRetry`, `isRetrying`, `isRetryDisabled` | Bloco `surface-form` do detalhe do plano: em geração (indicador e texto), demorando ("Está demorando mais que o normal" e "Atualizar") ou com falha (`error_message` ou texto reserva e "Tentar novamente"). `isRetryDisabled` (padrão `false`, Fase 8) desabilita "Tentar novamente" sem conexão. Visual e textos provisórios ⚠️ (`TODO.md` 2.6) |
| `LessonPlanContent` | `lesson-plan-content.tsx` | `content` (`PlanContent`) | Conteúdo do plano concluído no detalhe (Fase 11): "Objetivos" e "Recursos" em lista com "•" (marcador oculto do leitor de tela), "Desenvolvimento" com as etapas numeradas (título em `font-sans-bold`, "N min" em `caption` `text-muted` e a descrição) e "Avaliação" em parágrafo. Títulos de seção com papel de cabeçalho, nos estilos do `MarkdownText`. Seção vazia não aparece. Tela não desenhada ⚠️ (`TODO.md` 2.6 e 5.50) |

## Domínio (`src/components/`) — Aulas, existem

Nenhum busca dado: a tela passa tudo por props. A turma e a sala do card vêm de `classGroupAndRoom` e o tema, de `lessonTopic`, os dois em `src/lib/lessons.ts` (Fase 11, commit `f32e726`, `TODO.md` 5.33). As diferenças em relação ao PDF estão em `TODO.md` 2.26.

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `LessonCard` | `lesson-card.tsx` | `subject`, `classGroupAndRoom`, `topic` (ou `null`), `startsAt`, `endsAt`, `isCanceled`, `onPress` | Card `surface-mint` de "Minhas Aulas": disciplina, turma e sala (`classGroupAndRoom`, como "3º Médio B • Sala 14": as partes não vazias de `class_group` e `location`, unidas por " • ", sem prefixo "Sala" posto pelo app; vazio não é desenhado), `Chip` `tag` do tema, `Chip` de status `error` "Cancelada", dia (`relativeDayLabel`) e horário (`shortTimeRange`). O card inteiro é um controle só, com papel de link e nome que reúne tudo o que ele mostra. Sem sombra; chip de tema e marca "Cancelada" provisórios ⚠️ |
| `LessonForm` | `lesson-form.tsx` | `initialLesson`, `planOptions`, `submitLabel`, `onSubmit` | Formulário de "Nova aula" e "Editar Aula", com `react-hook-form` e `zod`: blocos "Informações Básicas" (`TextField`, `DateField`, `TimeField`) e "Vincular Plano de aula" (`SelectField`). Entrega a `onSubmit` os horários já em UTC ISO 8601; se `onSubmit` rejeitar com erro da API, marca os campos pelo `error.details` e mostra o `FormAlert`, sem limpar o formulário. Sem conexão (`useCanWrite`), o botão fica desabilitado e os campos, editáveis |
| `DateSelector` | `date-selector.tsx` | `value` (`Date`), `onChange` | Pílula `primary` do cabeçalho de "Minhas Aulas": mostra o dia por extenso (`localLongDate`) e abre o seletor nativo de data (`useNativeDateTimePicker`). Rótulo acessível "Data das aulas" |

## Domínio (`src/components/`) — Atividades, existem

Nenhum busca dado: a tela passa tudo por props. As diferenças em relação ao design estão em `TODO.md` 2.27.

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `ActivityItem` | `activity-item.tsx` | `title`, `lessonText`, `startsAt`, `isDone`, `onPress` | Item `surface-form` de "Minhas atividades": ícone `file-text` sobre `chip-tag` (o mesmo em todo item ⚠️), título, `lessonText` ("disciplina – turma", "Avulsa" ou "Aula indisponível", montado pela tela com `activityLessonText`), horário (`relativeShortDateTime`), marcador (`circle` em `text-muted` ou `circle-check` em `primary`) e seta. O item inteiro é um controle só, com papel de link e nome que reúne tudo, inclusive "Concluída" ou "Não concluída" |
| `ActivityForm` | `activity-form.tsx` | `initialActivity`, `lessonOptions`, `onSubmit` | Formulário do cadastro e da edição, com `react-hook-form` e `zod`, num `FormSection` sem título: "Título da atividade" (obrigatório), "Vincular a uma aula" (`SelectField` opcional), "Tipo de atividade" ("Com aula" / "Avulsa", grupo de rádio que segue a aula vinculada: "Avulsa" desfaz o vínculo e "Com aula" sem aula abre a lista ⚠️), "Data e horário" (`DateField` e `TimeField` com `labelHidden`) e "Descrição" (obrigatória, decisão de 14 de outubro de 2026). Entrega a `onSubmit` o horário em UTC ISO 8601; erro da API marca os campos e mostra o `FormAlert`. Botão "Salvar", desabilitado sem conexão (`useCanWrite`) |

## Domínio (`src/components/`) — Agenda, existem

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `WeekStrip` | `week-strip.tsx` | `week` (qualquer dia da semana exibida), `today` | Faixa de dias, só de exibição, sem toque: as siglas ("SEG" a "DOM", ocultas do leitor de tela) e sete pílulas de segunda a domingo, com sigla e dia do mês. Hoje fica em `primary-dark` com texto `on-primary`, os demais em `surface-mint` com texto `primary-dark`; fora da semana exibida, nenhum dia fica em destaque. Cada pílula é lida com a data ("Hoje, …" no dia atual) e marcada como selecionada quando é hoje; a fileira tem papel de lista e o rótulo "Semana de {dia} a {dia}" |
| `WeekLessonsSummary` | `week-lessons-summary.tsx` | `lessonCount`, `onDetailsPress` | Resumo do topo da Agenda: bloco `info` com o número e "Aulas" (oculto do leitor de tela, porque repete o texto), o texto "Você possui o total de N aulas programadas para essa semana" (no singular para 1: "aula programada", bloco "Aula") e o `Button` `outline` "Ver detalhes" (no design, pílula baixa `primary-dark` ⚠️). O N é calculado pela tela (`TODO.md` 5.39) |

## Domínio (`src/components/`) — Início e Perfil, existem

Nenhum busca dado: a tela passa tudo por props. As notificações vêm de `GET /notifications/` (`useNotifications`, em `src/api/notifications.ts`, desde a Fase 11, commit `5988fca`), e o tipo dos itens do Histórico, de `src/mocks/profile.ts` (`TODO.md` 5.42). As diferenças em relação ao PDF estão em `TODO.md` 5.44.

| Componente | Arquivo | Props | O que faz |
|---|---|---|---|
| `CounterTile` | `counter-tile.tsx` | `value`, `label`, `tone` (`counter-1`, `counter-2` ou `counter-3`) | Cartão de "Atividade do dia": número em `font-sans-bold` no estilo `title`, na cor do `tone` (no design o número é maior, sem token ⚠️), e rótulo `caption` em `text-muted` abaixo, sobre fundo `background` com borda `border` no lugar da sombra. Lido como um item só ("3 Planos"). `counter-1` sobre branco fica abaixo do contraste mínimo (`TODO.md` 2.17) |
| `RecentLessonPlanItem` | `recent-lesson-plan-item.tsx` | `title`, `subject`, `grade`, `onPress` | Item `surface-form` de "Planos recentes": ícone `notebook-text` sobre círculo `chip-neutral` (o mesmo em todo item ⚠️), título em até 2 linhas, "disciplina • turma" e seta. O item inteiro é um controle só, com papel de link e nome "{título}, {disciplina • turma}". Sem sombra ⚠️ |
| `NotificationsModal` | `notifications-modal.tsx` | `visible`, `state` (`QueryScreenState` da primeira página), `notifications` (`{ id, title, message, created_at }`, das páginas já carregadas), `isLoadingMore`, `loadMoreError` (ou `null`), `onEndReached`, `onLoadMorePress`, `onRequestClose` | Lista aberta pelo sino do Início, em cartão centralizado (`ModalCard`): título "Notificações" e, pelo `QueryStateView`, carregando ("Carregando notificações", com três `Skeleton` `line`), erro com nova tentativa, `OfflineNotice` ou a lista. Vazia: "Nenhuma notificação no momento.". Cada item, lido junto: título, mensagem e horário em `text-muted` (`relativeShortDateTime`: "Hoje, 10:30" ou "13/09/2026, 18:00"), sem ícone por tipo. `onEndReached` é chamado na metade final da lista, para pedir a página seguinte; no rodapé, o indicador "Carregando mais notificações" ou, com `loadMoreError`, a mensagem em `FormAlert` e o `Button` `text` "Carregar mais notificações" (`onLoadMorePress`). Botão "Fechar"; fecha também ao tocar fora ou voltar. Visual provisório: o design não mostra o que o sino abre ⚠️ (`TODO.md` 5.52) |
| `HistoryItem` | `history-item.tsx` | `title`, `typeLabel`, `createdAt` (UTC da API), `onViewPress`, `onDeletePress`, `isDeleteDisabled` | Card `surface-mint` do Histórico: título, tipo ("Plano de aula"), olho ("Ver: {título}", em `primary-dark`), lixeira ("Excluir: {título}", em `destructive`, desabilitada com `isDeleteDisabled`) e, abaixo de uma linha `border`, "Data de criação: {data}" (`localShortDate`). A lixeira sobre `surface-mint` fica abaixo do contraste mínimo (`TODO.md` 2.17) |
| `PasswordRuleChecklist` | `password-rule-checklist.tsx` | `password` | Lista dos requisitos da senha nova (`PASSWORD_RULES`, de `src/lib/password-rules.ts`), marcados enquanto a pessoa digita: `circle-check` quando atendido e `circle` quando pendente, em `link`, com o texto em `caption`. Cada requisito é lido como "{requisito}: atendido" ou "pendente". Só retorno rápido; a política é a do backend. Usado em Nova senha e em Alterar Senha (Fase 11, commit `5988fca`) |
| `SettingsRow` | `settings-row.tsx` | `icon`, `label` e, ou `onPress` com `accessibilityRole` (`link` leva a outra tela, `button` age na própria tela), ou `value` | Linha de Configurações com borda inferior `border` e altura mínima de toque: ícone Lucide e rótulo; com `onPress`, a seta `chevron-right` e o toque; com `value`, o dado só de leitura à direita em `text-muted`, lido como "{rótulo}: {valor}" (a "Versão") |

`lesson-card.tsx`, `activity-item.tsx` e `plan-status-badge.tsx` são os nomes previstos em `architecture-mobile.md` §2, e existem com esses nomes.

## Regras

1. Cor, raio e espaçamento só por token (skill `design-tokens`).
2. Todo componente interativo cumpre a skill `native-accessibility`: papel, rótulo, estado e 44pt.
3. Componente não busca dado: recebe por `props`. Quem chama a API é o hook da tela (skill `mobile-api-layer`).
4. Componente não formata data: recebe o texto pronto ou usa `src/lib/dates.ts`.
5. Componente que o design não mostra não é criado por antecipação.
6. Ícone vem do Lucide, um import por ícone (`lucide-react-native/icons/<nome>`): ver `tokens.md`.
