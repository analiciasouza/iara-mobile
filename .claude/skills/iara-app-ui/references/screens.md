# Telas do app IARA

Para cada tela: página do PDF, rota, o que entra, endpoints e o que é **mockado**. Campos conferidos contra o schema OpenAPI do backend — se `src/api/types.gen.ts` divergir, ele vence este arquivo.

- ⚠️ = a confirmar com o usuário antes de fixar.
- **Mockado** = o design mostra e a API ainda não atende. Construir como no design, com dado e ação de exemplo isolados em `src/mocks/`, conforme a regra 4 do `SKILL.md`. A lista do que falta na API está em `TODO.md` §1.
- Rotas: as de `architecture-mobile.md` §2. Estados de tela seguem `screen-states`.

## Mapa de rotas

| Tela | Arquivo em `src/app/` | PDF |
|---|---|---|
| Login | `(auth)/login.tsx` | p. 4 |
| Esqueceu a senha | `(auth)/forgot-password.tsx` | p. 4 |
| E-mail enviado | `(auth)/email-sent.tsx` | p. 4 |
| Nova senha | `(auth)/new-password.tsx` | p. 4 |
| Início | `(app)/(home)/index.tsx` | p. 5 |
| Ativar lembretes | `(app)/(home)/enable-reminders.tsx` | p. 5 |
| Planos de Aula | `(app)/lesson-plans/index.tsx` | p. 6 |
| Criar Plano com IARA | `(app)/lesson-plans/new.tsx` | p. 6 |
| Detalhe do plano | `(app)/lesson-plans/[id].tsx` | não desenhada ⚠️ |
| Minhas Aulas | `(app)/lesson-plans/lessons/index.tsx` | p. 7 |
| Nova aula | `(app)/lesson-plans/lessons/new.tsx` | p. 7 |
| Dados da aula | `(app)/lesson-plans/lessons/[id]/index.tsx` | p. 7 |
| Editar aula | `(app)/lesson-plans/lessons/[id]/edit.tsx` | p. 7 |
| Minhas Atividades | `(app)/lesson-plans/activities/index.tsx` | p. 8 |
| Cadastro de atividade | `(app)/lesson-plans/activities/new.tsx` | p. 8 |
| Detalhe da atividade | `(app)/lesson-plans/activities/[id]/index.tsx` | p. 8 |
| Editar atividade | `(app)/lesson-plans/activities/[id]/edit.tsx` | p. 8 ⚠️ |
| Agenda | `(app)/schedule/index.tsx` | p. 9 |
| Bem-Estar | `(app)/wellbeing/index.tsx` | p. 10 |
| Detalhe do conteúdo | `(app)/wellbeing/[id]/index.tsx` | p. 10 |
| Vídeo do conteúdo | `(app)/wellbeing/[id]/video/[mediaId].tsx` | p. 10 |
| Material em PDF | `(app)/wellbeing/[id]/pdf/[mediaId].tsx` | p. 10 |
| Meu Perfil | `(app)/profile/index.tsx` | p. 11 |
| Configurações | `(app)/profile/settings.tsx` | p. 11 |
| Alterar Senha | `(app)/profile/change-password.tsx` | não desenhada ⚠️ |
| Alterar Meus Dados | `(app)/profile/edit-details.tsx` | não desenhada ⚠️ |
| Sobre o Aplicativo | `(app)/profile/about.tsx` | p. 11 |

Modais (plano sendo criado, cancelar aula, excluir atividade, lembrete ativado) não são rotas.

## 1. Autenticação (p. 4)

**Login** — logotipo; "Bem-Vindo"; "Conecte-se e retome sua jornada no seu próprio ritmo."; campos "Digite seu e-mail" e "Digite sua senha" (com olho); link "Esqueci minha senha"; botão "Entrar".

- `POST /auth/token/` (`email`, `password`) → `GET /auth/me/` → segue a skill `auth-session`.
- Credencial inválida: alerta no formulário. O app é do professor: usuário `ADMIN` é bloqueado no login (decisão da usuária em 10 de outubro de 2026), com os tokens descartados, `POST /auth/logout/` em melhor esforço e o alerta "Este aplicativo é para professores. Administradores devem acessar o gerenciador web."

**Recuperação de senha pela API real** desde a Fase 11, em 24 de outubro de 2026 (commit `5988fca`, `TODO.md` 1.1 e 5.21), sem sessão (`src/api/password.ts`):

- "Enviar" e "Clique aqui para reenviar" → `POST /auth/password/reset/` (`email`), que responde sempre `204`; o reenvio mostra "Link reenviado. Confira sua caixa de entrada.".
- Nova senha é aberta pelo link do e-mail, `iara://new-password?uid=&token=`. Sem `uid` ou `token`, volta para "Esqueceu a senha?" ⚠️. A seta de voltar, sem tela anterior, leva ao login (`useGoBack("/login")`).
- "Criar nova senha" → `POST /auth/password/reset/confirm/` (`uid`, `token`, `new_password`) → login com o aviso "Senha alterada. Entre com a nova senha.". `details.new_password` vai para o campo; `details.token` (link inválido ou vencido) e outros campos, para o alerta do formulário (`TODO.md` 1.1).
- Link aberto com a pessoa logada não chega a Nova senha: o grupo `(auth)` fica atrás de `Stack.Protected` (`TODO.md` 5.52).

| Tela | Conteúdo |
|---|---|
| Esqueceu a senha? | "Digite o e-mail cadastrado e enviaremos o link para você criar uma nova senha."; campo "Digite seu e-mail."; botão "Enviar" |
| E-mail enviado | Ilustração de envelope; "Enviamos um link de confirmação para:"; e-mail; "Não recebeu o email? Clique aqui para reenviar" |
| Nova senha | "Crie uma senha forte"; "Confirme sua senha"; checklist (mínimo de 8 caracteres, uma letra maiúscula, uma minúscula, um número, um caractere especial); "Criar nova senha"; "Cancelar" |

## 2. Início (p. 5)

**Implementado** na Fase 9, em 16 de outubro de 2026, hoje em `(app)/(home)/index.tsx`, com as decisões da usuária dessa data (`TODO.md` 2.1 e 5.42). Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.45). As diferenças em relação ao PDF estão em `TODO.md` 5.44. Componentes em `components.md` (`HomeHeader` e Início e Perfil).

- Saudação "Olá, {primeiro nome}!" → `GET /auth/me/` (`name`, por `useCurrentUser`; `firstName` em `src/lib/person-name.ts`). Sem nome carregado, "Olá!". Sem o e-mail abaixo, por decisão da usuária. Se `GET /auth/me/` falhar, não há mensagem de erro (`TODO.md` 5.43).
- Botão "Criar Plano com IARA" (`Button` primário, sem ícone ⚠️) → `lesson-plans/new`.
- "Planos recentes": 3 itens (`RecentLessonPlanItem`), com título e "disciplina • turma", da primeira página de `GET /lesson-plans/`, na ordem da API (`useLessonPlans`); tocar abre `lesson-plans/[id]`. Vazio: o mesmo texto de Planos de Aula.
- "Cuide-se": fileira horizontal de `WellbeingCard`, cada um com 62% da largura da tela (medida aproximada ⚠️) → `GET /wellbeing/modules/` e `GET /wellbeing/categories/` (só categorias ativas na etiqueta); tocar abre `wellbeing/[id]`.
- "Atividade do dia": três contadores (`CounterTile`), "Planos", "Aulas" e "Atividades", por decisão da usuária (`TODO.md` 2.1). Os números vêm de `GET /reports/daily-summary/?starts_after=&starts_before=` com a janela de hoje (`useDailySummary`, chave `dailySummary(window)`), desde a Fase 11, commit `5988fca` (`TODO.md` 1.2): planos criados hoje, aulas de hoje sem as canceladas e atividades de hoje, contados pelo backend. Ficam inteiros dentro do cabeçalho verde, não sobre a curva ⚠️.
- Avatar: a foto de `GET /auth/me/` (`photo`); sem foto ou se ela não carregar, as iniciais (`TODO.md` 1.1).
- Sino → `NotificationsModal` com `GET /notifications/`, buscado só ao abrir, uma página por vez (`useNotifications`, `useInfiniteQuery`, chave `notifications`; `TODO.md` 1.2). Cada item: título, mensagem e horário ("Hoje, 10:30" ou "13/09/2026, 18:00"), sem ícone por tipo. Estados: carregando, erro com nova tentativa, sem conexão e vazio ("Nenhuma notificação no momento."). A lista aberta não foi desenhada ⚠️ (`TODO.md` 5.52).
- Estados: cada bloco tem carregando e erro próprios (`QueryStateView` com `showOfflineNotice={false}`), e um `OfflineNotice` só aparece acima de todos quando algum bloco vem do cache sem conexão. Sem puxar para atualizar.

**Sem mock** desde a Fase 11, em 24 de outubro de 2026 (commit `5988fca`, `TODO.md` 5.42): `src/mocks/home.ts` e `src/mocks/notifications.ts` foram removidos.

**Ativar lembretes** — "Ative os lembretes de atividades do IARA"; três benefícios (lembretes pontuais, avisos prévios de planejamento, respeito ao seu descanso); "Permitir Notificações"; "Agora Não (Lembrar mais tarde)".

- "Permitir Notificações" → permissão do sistema → `POST /notifications/devices/` (`expo_token`, `platform`). Seguir a skill `push-notifications`.
- Aparece ao entrar no Início, com sessão ativa, só enquanto a permissão nunca foi pedida; depois de "Agora Não", volta 7 dias depois (`REMINDERS_SNOOZE_DAYS`, decisão da usuária em 22 de outubro de 2026, `TODO.md` 2.11).

## 3. Planos de Aula (p. 6)

**Implementado** na Fase 5, em 11 de outubro de 2026, com as decisões da usuária dessa data (`TODO.md` 2.7 e 2.8): a lista e a exclusão usam a API real (`GET /lesson-plans/` e `DELETE /lesson-plans/{id}/`, em `src/api/lesson-plans.ts`, chave `lessonPlansList`). Desde a Fase 11, em 24 de outubro de 2026 (commit `0fbffcf`), criar, acompanhar, tentar de novo e detalhar também usam a API real (`POST /lesson-plans/`, `GET /lesson-plans/{id}/` e `POST /lesson-plans/{id}/retry/`, `TODO.md` 5.14), e a busca e o filtro por disciplina vão à API (chave `lessonPlansListWith`). Só rodou no Jest: nada foi conferido contra o backend real nem em aparelho (`TODO.md` 5.32 e 5.50). As diferenças em relação ao PDF estão em `TODO.md` 2.24. Componentes em `components.md` (Planos de Aula e `ActionMenu`).

**Sem conexão** (Fase 8, `useCanWrite`): a lista e o detalhe mostram o `OfflineNotice` pelo `QueryStateView`, e a conversa, no topo; ficam desabilitados "Gerar Plano de Aula" (respostas editáveis), "Excluir" no menu (⋮) e na confirmação e "Tentar novamente" do plano com falha. "Atualizar" e "Carregar mais planos" só leem e não são bloqueados.

**Lista** — "Pronto para criar seu plano de aula?"; botão "Criar Plano com IARA"; atalhos "Minhas aulas" e "Minhas atividades"; "Meus Planos de Aula" com cards.

- `GET /lesson-plans/` (paginada). Card: `title`, `subject`, `grade`, `status`.
- Chip de status: `COMPLETED` → "Concluído"; `PENDING`/`PROCESSING` → "Em Andamento"; `FAILED` → "Erro ao Processar". O percentual ("100%", "40%") não existe na API: é regra do app, fixa por status (100 em `COMPLETED`, 40 em `PENDING` e `PROCESSING`, nenhum em `FAILED`), em `lessonPlanProgressPercent` de `src/lib/lesson-plan-progress.ts`, por decisão da usuária em 21 de outubro de 2026 (`TODO.md` 1.3).
- Card sem "N Arquivos": plano de aula não tem arquivos, fora do MVP por decisão da usuária em 21 de outubro de 2026 (`TODO.md` 1.3). O rodapé do card tem só o chip de status, à direita.
- Busca (lupa) e chips de disciplina: `?search=` (parte do título, sem espaços nas pontas, enviada 400 ms depois da última letra, `SEARCH_DEBOUNCE_MS`) e `?subject=` (disciplina inteira), feitos pelo backend sem diferenciar maiúsculas. O backend não ignora acentos (`TODO.md` 1.3).
- Menu (⋮) do card (`ActionMenu`): "Ver plano" e "Excluir", este com confirmação, por decisão da usuária em 11 de outubro de 2026 (`TODO.md` 2.8); sem "Tentar novamente" no menu. O menu aberto não foi desenhado ⚠️.

**Mockado** (`src/mocks/lesson-plans.ts`, `TODO.md` 1.3 e 5.30): quais disciplinas aparecem nos chips e a contagem de cada uma, tiradas dos planos já carregados da lista sem filtro (`mockedSubjectFilters`); com filtro, a tela faz duas buscas, a filtrada e a sem filtro. O "Todos (N)" é o `count` da lista sem filtro. A API não tem lista de disciplinas.

**Criar Plano com IARA** — conversa: balões da IARA e cartões de resposta com lápis; botão "Gerar Plano de Aula".

| Pergunta no design | Campo da API |
|---|---|
| Disciplina | `subject` |
| Turma e ano ("Selecione a turma") | `grade` — texto livre; ⚠️ a origem das opções da lista não existe na API |
| Título da aula | `title` |
| Conceito / objeto de conhecimento | `topic` ⚠️ |

- `POST /lesson-plans/` → `202`. Seguir a skill `lesson-plan-polling`.
- `duration_minutes` e `notes` são opcionais no `POST` (`LessonPlanCreate` só exige `title`, `subject`, `grade` e `topic`), e o design não os pergunta. O app envia só os quatro campos da conversa, e o backend aplica o padrão (50 e `""`) (`TODO.md` 1.3). A resposta `202` traz o `LessonPlan` inteiro, gravado no cache do detalhe.
- Opções de "Selecione a turma": mock, três turmas fixas (`mockedClassOptions`, `TODO.md` 1.3 e 5.30).
- Modal "Seu plano de aula está sendo criado nesse momento!" / "Ok, Entendi.": o botão abre o detalhe do plano (`lesson-plans/[id]`), que ocupa o lugar da conversa na pilha, por decisão da usuária em 11 de outubro de 2026 (`TODO.md` 2.7).

**Detalhe do plano** ⚠️ — tela **não desenhada** (`TODO.md` 2.6). Cabeçalho "Planos de Aula", título do plano, "disciplina • turma" e chip de status; fora de `COMPLETED`, o bloco de situação da geração (`LessonPlanGenerationStatus`), provisório.

- `GET /lesson-plans/{id}/` com o polling da skill `lesson-plan-polling`; "Tentar novamente" → `POST /lesson-plans/{id}/retry/`.
- `content` (`PlanContent`, `null` até `COMPLETED`) em quatro seções, por decisão da usuária em 24 de outubro de 2026 (`LessonPlanContent`): "Objetivos" (lista de `objectives`), "Desenvolvimento" (`steps` numeradas, com o título em negrito, "N min" em texto pequeno cinza e a descrição), "Recursos" (lista de `resources`) e "Avaliação" (`assessment`). Seção vazia não aparece. Plano concluído com `content` nulo mostra só o cabeçalho e o chip, sem mensagem. Sem aviso de conteúdo de exemplo.
- O formato das etapas e o plano sem conteúdo são escolhas a confirmar (`TODO.md` 5.50).

## 4. Minhas Aulas (p. 7)

**Implementado** na Fase 6, em 13 de outubro de 2026, com as decisões da usuária dessa data: integração com a API real para listar, detalhar, criar, editar, vincular, trocar e desvincular plano e cancelar. Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.35). As diferenças em relação ao PDF e as escolhas provisórias estão em `TODO.md` 2.26. Os hooks ficam em `src/api/schedule.ts`; as quatro telas usam `useQueryScreenState` e `QueryStateView`.

**Sem conexão** (Fase 8, `useCanWrite`): as quatro telas mostram o `OfflineNotice` pelo `QueryStateView`; "Criar aula" e "Salvar alterações" ficam desabilitados, com os campos editáveis, e, em Dados da aula, também "Vincular Plano", "Trocar Plano", "Desvincular", "Cancelar esta aula" e "Ok, Cancelar aula.". Abrir a edição continua permitido.

**Lista** (`lesson-plans/lessons/index.tsx`) — seletor de data no cabeçalho (`DateSelector`); "Minhas aulas hoje" ou, em outro dia, "Minhas aulas em 14 de setembro"; botão "+"; `LessonCard`; puxar para atualizar.

- `GET /schedule/lessons/?starts_after=&starts_before=`, em todas as páginas, com a janela do dia selecionado (`useLessonsInWindow`, desde 24 de outubro de 2026, commit `86b3dde`, `TODO.md` 1.4 e 5.49); ao trocar de dia, o anterior fica na tela até o novo chegar.
- O card mostra a turma e a sala juntas, sem o prefixo "Sala": as partes não vazias de `class_group` e `location`, unidas por " • " (`classGroupAndRoom`, em `src/lib/lessons.ts`); o mesmo texto aparece em "Turma" de Dados da aula ⚠️ (`TODO.md` 5.51).
- Ordem: do início mais cedo ao mais tarde. Tocar no card abre Dados da aula ⚠️.
- Data do card: "Hoje, 20 de março", "Amanhã, 21 de março" e, nos demais dias, "Segunda-feira, 14 de setembro".
- Aula cancelada continua na lista, com a marca "Cancelada" (o visual da marca é provisório ⚠️).
- Vazio: "Você não tem aulas hoje. Toque em “+” para criar uma aula." (texto do app; em outro dia, "em 13 de setembro").

**Nova aula / Editar aula** (`lessons/new.tsx` e `lessons/[id]/edit.tsx`, com o `LessonForm`) — blocos "Informações Básicas" e "Vincular Plano de aula"; botões "Criar aula" / "Salvar alterações".

| Campo no design | Campo da API |
|---|---|
| Nome da disciplina | `subject` |
| Turma | `class_group` (desde a Fase 11, commit `f32e726`). Aula criada antes disso tem a turma em `location` e `class_group` vazio: na edição, o campo abre vazio (`TODO.md` 1.4) |
| Data da aula + Hora de Início | `starts_at` |
| Data da aula + Hora de Término | `ends_at` |
| Plano de aula (lista) | `lesson_plan_id` — opções de `GET /lesson-plans/`, em todas as páginas |
| — | `title` e `location` (sala), sem campo no design: não são enviados no `POST` nem no `PATCH`. Sem `title`, o backend dá à aula o nome da disciplina; a edição mantém o `title` e a `location` que a aula tinha |

- `POST /schedule/lessons/`; `PATCH /schedule/lessons/{id}/`.
- Depois de "Criar aula", o app abre Dados da aula da aula criada, com o `id` da resposta `201`, no lugar do formulário (`router.replace`): voltar dali leva a Minhas Aulas. A aula da resposta vira o detalhe em cache, e a criação só termina depois de buscar de novo as janelas de aulas. Depois de "Salvar alterações", o app volta para Dados da aula, e a resposta do `PATCH` também vira o detalhe em cache.
- O término precisa ser depois do início, no mesmo dia. Na edição não há como tirar o plano pelo campo; isso é feito por "Desvincular" (`TODO.md` 5.34).
- Editar Aula aberta por link em aula cancelada: "Esta aula foi cancelada e não pode ser editada.", sem formulário ⚠️.

**Dados da aula** (`lessons/[id]/index.tsx`) — título da aula (`title`); lápis para editar; campos só de leitura (`ReadOnlyField`); "Plano Vinculado" com "Trocar Plano" e "Desvincular"; link "Cancelar esta aula".

- `GET /schedule/lessons/{id}/`; a aula que já está na lista em cache abre sem esperar a rede. "Vincular Plano", "Trocar Plano" e "Desvincular": `PATCH` com `lesson_plan_id` (novo id ou `null`).
- Aula sem plano: "Nenhum plano de aula vinculado." e o botão "Vincular Plano", que abre a mesma lista de "Trocar Plano" (`OptionListModal`; a lista aberta não foi desenhada ⚠️).
- O título do plano vinculado vem da lista de planos; `GET /lesson-plans/{id}/` não é chamado. Plano fora da lista: "Plano de aula indisponível" ⚠️.
- Modal "Tem certeza que deseja cancelar esta aula?" / "Esta ação cancelará a ocorrência na agenda. O plano de aula associado permanecerá preservado." / "Ok, Cancelar aula." → `PATCH` com `is_canceled: true`. O modal tem também o botão cinza "Manter aula", fora do design. O cabeçalho muda para "Cancelar Aula" enquanto o modal está aberto.
- Aula cancelada: marca "Cancelada", sem as ações de editar, vincular, trocar, desvincular e cancelar; depois de confirmar, a pessoa permanece em Dados da aula.
- "Excluir" (`DELETE /schedule/lessons/{id}/`) está fora, por decisão da usuária, até ela decidir (`TODO.md` 2.9); por isso o link não diz "Cancelar ou Excluir esta aula".

**Sem mock** desde a Fase 11, em 24 de outubro de 2026 (commit `f32e726`, `TODO.md` 5.33): `src/mocks/lessons.ts` foi removido. O chip de tema do card é o título do plano vinculado (sem plano, sem chip), regra definitiva da usuária, em `lessonTopic` de `src/lib/lessons.ts`.

⚠️ A confirmar: os pontos de design de `TODO.md` 2.26 (botões de plano, chip de tema, marca "Cancelada" e as demais escolhas provisórias).

## 5. Minhas Atividades (p. 8)

**Implementado** na Fase 7, em 15 de outubro de 2026, com as decisões da usuária de 14 de outubro de 2026 (`TODO.md` 1.5 e 2.14). Listar, filtrar, detalhar, criar, editar, concluir, desfazer, ligar e desligar o lembrete e excluir chamam a API real (`src/api/schedule.ts`, chaves `activitiesAll`, `activityLists`, `activitiesList(filter)` e `activity(id)`; o filtro e o lembrete desde a Fase 11, commit `f32e726`). Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.38). As diferenças em relação ao design e as escolhas provisórias estão em `TODO.md` 2.27. As quatro telas têm o cabeçalho "Atividades" e usam `useQueryScreenState` e `QueryStateView`.

**Lista** (`lesson-plans/activities/index.tsx`) — vazia: botão "Cadastrar Atividades" e título "Minhas Atividades". Com itens: botão "Nova atividade" (sem o "+" do design ⚠️), chips "Todas / Com aula / Avulsas", título "Minhas atividades" e `ActivityItem`; puxar para atualizar.

- `GET /schedule/activities/`, em todas as páginas, na ordem da API, sem ordenar por data. O chip vai à API: "Todas" sem parâmetro, "Com aula" com `?has_lesson=true` e "Avulsas" com `?has_lesson=false`, cada um com o próprio cache (`activitiesList(filter)`); ao trocar de chip, a lista anterior fica na tela até a nova chegar. A aula vinculada de cada item é buscada pelo id (`useLessonsById`) e dá a linha "disciplina – turma • sala".
- O estado vazio do design (sem chips) só aparece em "Todas". Num chip de filtro, os chips continuam na tela com a lista vazia, carregando ou com erro, para a pessoa trocar de filtro ⚠️ (`TODO.md` 5.51).
- Chip sem resultado: "Você ainda não tem atividades.", "Nenhuma atividade vinculada a uma aula." ou "Nenhuma atividade avulsa." (textos do app).

**Cadastro / edição** (`activities/new.tsx` e `activities/[id]/edit.tsx`, com o `ActivityForm`) — bloco único, sem título; botão "Salvar". A edição é o mesmo formulário, preenchido (decisão de 14 de outubro de 2026, `TODO.md` 2.14).

| Campo no design | Campo da API |
|---|---|
| Título da atividade * | `title` |
| Vincular a uma aula (opcional) | `lesson_id` — opções das aulas de 30 dias antes a 60 dias depois da data da atividade (sem data, em torno de hoje), mais a aula já escolhida, mesmo fora da janela (desde 24 de outubro de 2026, commit `86b3dde`, `TODO.md` 1.5 e 5.49) |
| Tipo: "Com aula" / "Avulsa" | Não é campo: decorre de `lesson_id` preenchido ou nulo |
| Data e horário | `starts_at` |
| Descrição | `description` — opcional na API (`ActivityCreate` no `types.gen.ts`), mas obrigatória no app, com asterisco, embora o design a marque como opcional: decisão da usuária de 14 de outubro de 2026, mantida em 24 de outubro de 2026 (`TODO.md` 1.5) |

- O segundo grupo usa "Data e horário", a correção da p. 17.
- `POST /schedule/activities/`: a resposta `201` traz a atividade inteira, e depois de "Salvar" o app abre o detalhe da atividade criada no lugar do formulário (`router.replace`); voltar dali leva a Minhas Atividades. `PATCH /schedule/activities/{id}/`: depois de "Salvar", volta para o detalhe.
- A resposta do `POST` e do `PATCH` vira o detalhe em cache, e a mutação só termina depois de buscar de novo as listas (`activityLists`), não o detalhe ⚠️ (`TODO.md` 5.51).

**Detalhe** (`activities/[id]/index.tsx`) — título, aula e turma, horário, chip do tipo, descrição; "Concluída" / "Marcar como não concluída"; ações Editar, Excluir, Lembrete.

- `GET /schedule/activities/{id}/`, declarado no `types.gen.ts` (`schedule_activities_retrieve`): o detalhe parte da atividade que está na lista em cache e busca pelo id a que não está. O endpoint não foi conferido contra o backend (`TODO.md` 1.5).
- Concluir e desfazer: `PATCH` com `is_done`, com retorno em `FormAlert`. Excluir: modal "Excluir esta atividade?" → `DELETE /schedule/activities/{id}/`, que volta para Minhas Atividades.
- Lembrete: interruptor (`accessibilityRole="switch"`) que envia `PATCH` com `reminder_enabled`. Ligado, a ação diz "Lembrete", com o sino (`Bell`) cheio; desligado, "Ativar lembrete", com o sino vazado. A ação mostra o valor que a API devolve; durante o envio, o ícone dá lugar ao progresso. Depois de ligar, o modal "Lembrete ativado!" ("Esta atividade possui horário definido e receberá um lembrete no dia e hora programados.", ícone `BellDot`); depois de desligar, "Lembrete desativado", sem texto, com o sino vazado. O botão é "Entendi". Em erro, inclusive `NOT_FOUND`, a mensagem aparece no `FormAlert`, e a pessoa fica na tela. O visual do desligado e do aviso de desativado é provisório ⚠️ (`TODO.md` 5.51).

**Sem conexão** (Fase 8, `useCanWrite`): as quatro telas mostram o `OfflineNotice` pelo `QueryStateView`; "Salvar" fica desabilitado no cadastro e na edição, com os campos editáveis, e, no detalhe, "Concluída", "Marcar como não concluída", "Excluir" (a ação e a confirmação) e "Lembrete". "Editar" continua liberado. O lembrete fica bloqueado porque ligar e desligar é um `PATCH` de `reminder_enabled`, e a notificação é enviada pelo backend (`architecture-core.md` §5.2); o bloqueio foi decidido pela usuária em 16 de outubro de 2026.

**Sem mock** desde a Fase 11, em 24 de outubro de 2026 (commit `f32e726`, `TODO.md` 5.36): `src/mocks/activities.ts` foi removido; o filtro e o lembrete vão à API.

## 6. Agenda (p. 9)

**Implementado** na Fase 8, em 15 de outubro de 2026, em `schedule/index.tsx`, com as decisões da usuária dessa data (`TODO.md` 2.10, 2.18 e 5.39). Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.41). As diferenças em relação ao PDF estão em `TODO.md` 2.28. Cabeçalho curvo "Agenda", com a seta de voltar para o Início.

- Resumo (`WeekLessonsSummary`): "Você possui o total de N aulas programadas para essa semana" (no singular para uma aula). O N **não** vem do `count` da API: é contado no app, sobre as aulas da semana exibida, sem as canceladas (`scheduledLessonCount`, em `src/lib/lessons.ts`, `TODO.md` 1.4 e 5.39), porque o `count` da listagem inclui as canceladas. "Ver detalhes" abre Minhas Aulas (`/lesson-plans/lessons`), no dia de hoje, sem rota nova.
- Mês e ano do primeiro dia da semana exibida ("Setembro 2026"), com as setas "‹" ("Semana anterior", fora do PDF) e "›" ("Próxima semana"), que voltam e avançam uma semana. A semana vai de segunda a domingo (`TODO.md` 2.18).
- `WeekStrip`, só de exibição, com o dia de hoje em destaque.
- "Compromissos de hoje", com a data por extenso abaixo do título, é sempre o dia de hoje, qualquer que seja a semana exibida; só aulas, sem atividades. "Próximas aulas" é o resto da semana exibida: na semana atual, de amanhã até domingo; nas outras, a semana inteira.
- Cards: o `LessonCard` de Minhas Aulas, com o chip de tema de `lessonTopic` (no PDF, uma linha compacta ⚠️); aula cancelada aparece com a marca "Cancelada", mas não entra no N. Tocar abre `lesson-plans/lessons/[id]`.
- Dados: `useLessonsInWindow` pede à API a semana exibida e a semana de hoje, de onde sai "Compromissos de hoje" (desde 24 de outubro de 2026, commit `86b3dde`, `TODO.md` 1.4 e 5.49); cada semana tem o próprio cache. Os planos (`useAllLessonPlans`) dão o chip de tema.
- Estados: carregando com skeleton ("Carregando agenda"), erro com "Tentar novamente", vazios "Nenhuma aula hoje.", "Nenhuma outra aula nesta semana." (semana atual) e "Nenhuma aula nesta semana." (outras), sem ação de criar; puxar para atualizar, que não faz nada sem rede.
- Abre sem conexão a partir do cache persistido, com o `OfflineNotice` (skill `offline-cache`); conferido só no Jest.

## 7. Bem-Estar (p. 10)

**Implementado** na Fase 4, em 10 de outubro de 2026, com as decisões da usuária dessa data. Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.29). As diferenças em relação ao PDF estão em `TODO.md` 2.23. Os hooks ficam em `src/api/wellbeing.ts`; as quatro telas usam `useQueryScreenState` e `QueryStateView` para carregando, erro e sem conexão.

**Lista** (`wellbeing/index.tsx`) — "Categorias" em chips, com "Todos" na frente; "Cuidar de você também é parte do ensino."; conteúdo em destaque (`FeaturedWellbeingCard`); "Tópicos de saúde mental" com `WellbeingCard`; puxar para atualizar.

- `GET /wellbeing/categories/` (chips) e `GET /wellbeing/modules/` (`title`, `summary`, `category`, `media`). As duas listagens são buscadas em todas as páginas.
- Só categoria com `is_active: true` aparece: o backend já filtra, e o app mantém o filtro como defesa (`TODO.md` 1.6).
- Filtro por categoria: feito pela API, com `GET /wellbeing/modules/?category=<id>`; "Todos" não envia o parâmetro. Cada chip tem o próprio cache, e a lista do chip anterior fica na tela até a nova chegar. Sem rede, um chip nunca carregado mostra o estado de erro com os chips acima, para a pessoa voltar a outra categoria. Puxar para atualizar busca de novo as categorias, "Todos" e o chip selecionado (`TODO.md` 1.6, Fase 11).
- Destaque: o primeiro módulo de "Todos", na ordem da API, qualquer que seja o chip; por isso a tela mantém a busca de "Todos" junto da do chip. Ele só aparece no chip que o traz e não se repete nos cards. A duração é lida do arquivo do vídeo (`useVideoDuration`) e só aparece depois de conhecida; sem ela, o card fica sem a linha da duração. Não há rótulo de tipo depois da duração: a categoria fica só no chip, por decisão da usuária em 24 de outubro de 2026. O botão de play só aparece quando o módulo tem vídeo (`TODO.md` 1.6 e 5.53).
- Capa: a primeira mídia `IMAGE`, pela ordem de `position`; sem imagem, espaço reservado (`WellbeingCover`).
- Vazio: "Nenhum conteúdo de bem-estar disponível no momento." e, com filtro, "Nenhum conteúdo nesta categoria." (textos do app).

**Detalhe** (`wellbeing/[id]/index.tsx`) — capa, título, etiqueta da categoria, texto e bloco de mídias (`WellbeingAttachmentList`).

- `GET /wellbeing/modules/{id}/` (`body`, `media[]` com `kind`, `file`, `caption`, `position`). A URL de `file` vem pronta: o app nunca monta caminho de arquivo. O módulo que já está na lista em cache abre sem nova requisição enquanto o dado estiver no prazo.
- `body` é markdown: o app desenha o básico com `MarkdownText` (parágrafos, títulos, negrito, itálico e listas), sem biblioteca. O que fica de fora sai como texto (`TODO.md` 5.27).
- Bloco de mídias: uma linha por vídeo e "Material de apoio – PDF" por PDF, que abrem as telas abaixo; as imagens além da capa aparecem no próprio bloco, com a legenda. A linha do vídeo é "Vídeo – 5 min" depois que a duração é lida do arquivo (`useVideoDuration`, um player sem tela, mudo e parado por vídeo); até lá, ou se a leitura falhar ou não houver rede, fica só "Vídeo", sem nova tentativa até a tela ser reaberta. Duração em minutos inteiros arredondados ("5 min", e "75 min" acima de uma hora) e, abaixo de um minuto, em segundos ("45 s") (`TODO.md` 1.6 e 5.53).

**Vídeo** (`wellbeing/[id]/video/[mediaId].tsx`) — player dentro do app (`VideoPlayer`, sobre `expo-video`), título do módulo, o `summary` do módulo como subtítulo em negrito e o `caption` da mídia como instrução. Subtítulo e instrução somem quando estão vazios (decisão da usuária em 21 de outubro de 2026, `TODO.md` 1.6).

- Sem rede, o aviso "O vídeo precisa de conexão com a internet. Conecte-se para assistir." ocupa o lugar do player. Mídia que não existe no módulo: "Não encontramos este vídeo. Ele pode ter sido removido."

**PDF** (`wellbeing/[id]/pdf/[mediaId].tsx`) — `PdfPreviewCard` (nome, "PDF – 8 páginas • 2,4 MB" e miniatura ilustrativa com "1/8") e o botão "Abrir PDF".

- Páginas e tamanho vêm de `page_count` e `size_bytes` da mídia. Cada parte nula some: "PDF – 8 páginas", "PDF – 2,4 MB" ou só "PDF"; sem `page_count`, o "1/N" da miniatura também some. O tamanho usa base 1000, uma casa decimal com vírgula e sem ",0" final (`fileSizeLabel`, `TODO.md` 1.6 e 5.53).
- "Abrir PDF" abre a URL de `file` com `openBrowserAsync` do `expo-web-browser`. O app não lê o arquivo: não há biblioteca de PDF, e a miniatura é um ícone.
- O nome é o `caption` da mídia ou, sem ele, o título do módulo. Mídia que não existe no módulo: "Não encontramos este material. Ele pode ter sido removido."

**Mockado:** nada. Desde a Fase 11, em 24 de outubro de 2026, a duração do vídeo é lida do arquivo e páginas e tamanho do PDF vêm da API; `src/mocks/wellbeing-media.ts` foi removido (`TODO.md` 5.26).

⚠️ A confirmar: as decisões da Fase 11 (`TODO.md` 5.53) e os pontos de design de `TODO.md` 2.23.

## 8. Perfil (p. 11)

**Implementado** na Fase 9, em 16 de outubro de 2026, com as decisões da usuária dessa data (`TODO.md` 1.1, 2.13 e 5.42). Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.45). As diferenças em relação ao PDF estão em `TODO.md` 5.44. A pilha `profile/` tem `initialRouteName` (`TODO.md` 5.20): Configurações e Sobre o Aplicativo abertas por link voltam para Meu Perfil.

**Meu Perfil** (`profile/index.tsx`) — cabeçalho "Meu Perfil" com seta (sem tela anterior, leva ao Início), `Avatar`, nome e e-mail → `GET /auth/me/` (o e-mail em `on-primary`, não no tom claro do PDF ⚠️); botão "Configurações" (`Button` `inverse`) → `profile/settings`; "Histórico".

- Histórico: a lista inteira de planos de aula (`useAllLessonPlans`, `GET /lesson-plans/` em todas as páginas), do criado mais recentemente para o mais antigo, em `HistoryItem`, com o tipo "Plano de aula" em todo item; puxar para atualizar.
- Lupa: abre o campo "Buscar no histórico", que filtra por título no app (visual copiado da busca de Planos de Aula ⚠️) e limpa ao fechar.
- "Ver" abre `lesson-plans/[id]`. Excluir, mantido por decisão da usuária, abre o `LessonPlanDeleteModal` → `DELETE /lesson-plans/{id}/` (`useLessonPlanDeletion`), com o retorno em `FormAlert`. Sem conexão, a lixeira e a confirmação ficam desabilitadas (`useCanWrite`).
- Vazio: "Seu histórico ainda está vazio. Os planos de aula que você criar aparecem aqui." e, com busca, "Nenhum item do histórico com esse título." (textos do app).

**No app, sem endpoint** (`src/mocks/profile.ts`, `TODO.md` 1.1 e 5.42): a lista do Histórico é a de planos de aula, com a ordenação, a busca e o tipo feitos no app (`mockedProfileHistory` e `MOCKED_HISTORY_ITEM_TYPE`), por decisão da usuária; não é mais mock de API ausente. O `Avatar` mostra a foto de `GET /auth/me/` desde a Fase 11 (commit `5988fca`).

**Configurações** (`profile/settings.tsx`) — grupo "Configurações", com "Alterar Senha" e "Alterar Meus Dados"; grupo "Informações", com "Sobre o Aplicativo" e "Versão"; botão "Sair". As linhas são `SettingsRow`.

- "Versão": `appVersion()` de `src/lib/app-version.ts`, que lê `Constants.expoConfig?.version` (`version` do `app.json`) e mostra "Não informada" quando vem vazia.
- "Sair" (`Button` `destructive-outline`): abre a confirmação "Deseja sair da sua conta?", com "Sair" e "Cancelar" (não desenhada ⚠️), e chama o `signOut` do `auth-context`, conforme a skill `auth-session`. Vale também sem rede: o aviso ao backend é de melhor esforço e a sessão é apagada do aparelho. Se a limpeza no aparelho falhar: "Não foi possível sair da conta neste aparelho. Tente novamente.". O desregistro do aparelho do push segue como `TODO` da Fase 10 em `src/auth/auth-context.tsx`.

- "Alterar Senha" e "Alterar Meus Dados" abrem as telas abaixo (Fase 11, commit `5988fca`); o aviso "Em breve" saiu. Depois de salvar, elas voltam a Configurações com `router.dismissTo` e o parâmetro `notice` (`src/lib/settings-notice.ts`), e a tela mostra em `FormAlert` `success` "Senha alterada." ou "Seus dados foram atualizados.", até a pessoa sair dela ⚠️ (`TODO.md` 5.52).

**Alterar Senha** (`profile/change-password.tsx`) ⚠️ — tela **não desenhada**, no visual dos formulários do app: cabeçalho "Alterar Senha" com seta (sem tela anterior, Configurações); campos "Senha atual", "Nova senha" e "Confirmar nova senha", os três `PasswordField`, com olho; `PasswordRuleChecklist` abaixo de "Nova senha"; botão "Salvar alterações".

- `POST /auth/password/` (`current_password`, `new_password`) → `204` (`useChangePassword`). `details.current_password` e `details.new_password` vão para os campos; outros campos e demais erros, para o `FormAlert` (`TODO.md` 1.1).
- Validação no app: "Informe a senha atual", `newPasswordSchema` (`src/lib/form-schemas.ts`, a mesma de Nova senha), "Confirme a nova senha" e as senhas iguais.
- Sem conexão: `OfflineNotice` no topo e "Salvar alterações" desabilitado, com os campos editáveis (`useCanWrite`).

**Alterar Meus Dados** (`profile/edit-details.tsx`) ⚠️ — tela **não desenhada**, só com o nome, por decisão da usuária em 24 de outubro de 2026: cabeçalho "Alterar Meus Dados" com seta (sem tela anterior, Configurações); campo "Nome", preenchido com o nome de `GET /auth/me/`; botão "Salvar alterações".

- `PATCH /auth/me/` em JSON com `{ name }` (`useUpdateCurrentUser`); a resposta vira o usuário em cache (`me`), sem nova busca. `details.name` vai para o campo; o resto, para o `FormAlert`.
- Validação no app: "Informe seu nome" (nome vazio ou só com espaços).
- Estados: carregando ("Carregando seus dados") e erro com nova tentativa enquanto o usuário não está em cache; sem conexão, `OfflineNotice` no topo e "Salvar alterações" desabilitado (`useCanWrite`).
- A troca da foto ficou fora: exige escolher a imagem no aparelho, e `expo-image-picker` não foi aprovado (`TODO.md` 1.1).

**Sobre o Aplicativo** (`profile/about.tsx`) — conteúdo estático: "Desenvolvido por:" com "CESMAC/CITEC" em texto (não há arquivo do logotipo do CESMAC ⚠️) e os grupos "Professores e Pesquisadores envolvidos:", "Desenvolvedores responsáveis:" (com a correção da p. 17), "Designers:" e "Colaboração:", este vazio, como no PDF.

**Mockado** (`src/mocks/about.ts`, `TODO.md` 2.13): os nomes, provisórios ("Nome"), na quantidade do PDF, por decisão da usuária, até a lista ser definida.

## Correções de texto (PDF p. 17)

| Onde | Usar |
|---|---|
| Cancelar aula | "agenda", "permanecerá" |
| Bem-Estar | "equilibrada", "escolhas", "você", "Equilíbrio" |
| Sobre o aplicativo | "Desenvolvedores" |
| Aulas | A data dos cards segue a data do seletor |
