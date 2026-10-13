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
| Início | `(app)/index.tsx` | p. 5 |
| Ativar lembretes | `(app)/enable-reminders.tsx` | p. 5 |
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
| Sobre o Aplicativo | `(app)/profile/about.tsx` | p. 11 |

Modais (plano sendo criado, cancelar aula, excluir atividade, lembrete ativado) não são rotas.

## 1. Autenticação (p. 4)

**Login** — logotipo; "Bem-Vindo"; "Conecte-se e retome sua jornada no seu próprio ritmo."; campos "Digite seu e-mail" e "Digite sua senha" (com olho); link "Esqueci minha senha"; botão "Entrar".

- `POST /auth/token/` (`email`, `password`) → `GET /auth/me/` → segue a skill `auth-session`.
- Credencial inválida: alerta no formulário. O app é do professor: usuário `ADMIN` é bloqueado no login (decisão da usuária em 10 de outubro de 2026), com os tokens descartados, `POST /auth/logout/` em melhor esforço e o alerta "Este aplicativo é para professores. Administradores devem acessar o gerenciador web."

**Mockado:** "Esqueci minha senha" e as três telas seguintes, em `src/mocks/password-recovery.ts` (`TODO.md` 5.21). Não há endpoint de recuperação de senha (`architecture-core.md` §11.6: fora do MVP). Como nenhum e-mail chega, a tela E-mail enviado tem o botão provisório "Simular abertura do link (provisório)", fora do design, que leva a Nova senha; "Criar nova senha" com senha válida volta ao login com o aviso "Senha alterada. Entre com a nova senha.", sem mudar senha.

| Tela | Conteúdo |
|---|---|
| Esqueceu a senha? | "Digite o e-mail cadastrado e enviaremos o link para você criar uma nova senha."; campo "Digite seu e-mail."; botão "Enviar" |
| E-mail enviado | Ilustração de envelope; "Enviamos um link de confirmação para:"; e-mail; "Não recebeu o email? Clique aqui para reenviar" |
| Nova senha | "Crie uma senha forte"; "Confirme sua senha"; checklist (mínimo de 8 caracteres, uma letra maiúscula, uma minúscula, um número, um caractere especial); "Criar nova senha"; "Cancelar" |

## 2. Início (p. 5)

- Saudação "Olá, {nome}!" → `GET /auth/me/` (`name`; `email` abaixo ⚠️).
- Botão "Criar Plano com IARA" → `lesson-plans/new`.
- "Planos recentes": cards com título e "disciplina • turma" → `GET /lesson-plans/` (primeira página; `title`, `subject`, `grade`). ⚠️ Quantos itens.
- "Cuide-se": carrossel de `WellbeingCard` → `GET /wellbeing/modules/`.
- "Atividade do dia": três contadores. ⚠️ O que cada um conta não está definido; o PDF (p. 17) aponta que dois têm o mesmo rótulo "Planos" e um deveria ser "Aulas" ou "Atividades". Perguntar antes de implementar.

**Mockado:** foto do usuário (a API não tem foto), sino de notificações (não há lista de notificações), números dos contadores até a definição acima.

**Ativar lembretes** — "Ative os lembretes de atividades do IARA"; três benefícios (lembretes pontuais, avisos prévios de planejamento, respeito ao seu descanso); "Permitir Notificações"; "Agora Não (Lembrar mais tarde)".

- "Permitir Notificações" → permissão do sistema → `POST /notifications/devices/` (`expo_token`, `platform`). Seguir a skill `push-notifications`.
- ⚠️ Quando a tela aparece e quando volta a aparecer depois de "Agora Não".

## 3. Planos de Aula (p. 6)

**Lista** — "Pronto para criar seu plano de aula?"; botão "Criar Plano com IARA"; atalhos "Minhas aulas" e "Minhas atividades"; "Meus Planos de Aula" com cards.

- `GET /lesson-plans/` (paginada). Card: `title`, `subject`, `grade`, `status`.
- Chip de status: `COMPLETED` → "Concluído"; `PENDING`/`PROCESSING` → "Em Andamento"; `FAILED` → "Erro ao Processar".
- Menu (⋮) do card: ⚠️ ações não desenhadas. A API permite `DELETE /lesson-plans/{id}/` e `POST /lesson-plans/{id}/retry/`.

**Mockado:** busca (lupa), chips de filtro por disciplina (a listagem só aceita `page` e `page_size`), "N Arquivos" (campo inexistente) e o **percentual** do chip ("100%", "40%") (campo inexistente).

**Criar Plano com IARA** — conversa: balões da IARA e cartões de resposta com lápis; botão "Gerar Plano de Aula".

| Pergunta no design | Campo da API |
|---|---|
| Disciplina | `subject` |
| Turma e ano ("Selecione a turma") | `grade` — texto livre; ⚠️ a origem das opções da lista não existe na API |
| Título da aula | `title` |
| Conceito / objeto de conhecimento | `topic` ⚠️ |

- `POST /lesson-plans/` → `202`. Seguir a skill `lesson-plan-polling`.
- ⚠️ **`duration_minutes` e `notes` são obrigatórios na API e o design não os pergunta.** Não inventar valor padrão: perguntar ao usuário.
- Modal "Seu plano de aula está sendo criado nesse momento!" / "Ok, Entendi." ⚠️ Destino após o botão não desenhado; a arquitetura (§7.1) manda acompanhar em `lesson-plans/[id]`.

**Detalhe do plano** ⚠️ — tela **não desenhada**. A API devolve `content` sem formato documentado. Não inventar o layout: perguntar antes de implementar.

## 4. Minhas Aulas (p. 7)

**Implementado** na Fase 6, em 13 de outubro de 2026, com as decisões da usuária dessa data: integração com a API real para listar, detalhar, criar, editar, vincular, trocar e desvincular plano e cancelar. Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.35). As diferenças em relação ao PDF e as escolhas provisórias estão em `TODO.md` 2.26. Os hooks ficam em `src/api/schedule.ts`; as quatro telas usam `useQueryScreenState` e `QueryStateView`.

**Lista** (`lesson-plans/lessons/index.tsx`) — seletor de data no cabeçalho (`DateSelector`); "Minhas aulas hoje" ou, em outro dia, "Minhas aulas em 14 de setembro"; botão "+"; `LessonCard`; puxar para atualizar.

- `GET /schedule/lessons/`, em todas as páginas e sem janela: o schema ainda não tem `starts_after` e `starts_before`, e o recorte do dia selecionado é feito no app (`TODO.md` 1.4).
- Ordem: do início mais cedo ao mais tarde. Tocar no card abre Dados da aula ⚠️.
- Data do card: "Hoje, 20 de março", "Amanhã, 21 de março" e, nos demais dias, "Segunda-feira, 14 de setembro".
- Aula cancelada continua na lista, com a marca "Cancelada" (o visual da marca é provisório ⚠️).
- Vazio: "Você não tem aulas hoje. Toque em “+” para criar uma aula." (texto do app; em outro dia, "em 13 de setembro").

**Nova aula / Editar aula** (`lessons/new.tsx` e `lessons/[id]/edit.tsx`, com o `LessonForm`) — blocos "Informações Básicas" e "Vincular Plano de aula"; botões "Criar aula" / "Salvar alterações".

| Campo no design | Campo da API |
|---|---|
| Nome da disciplina | `subject` |
| Turma | `location` — a API não tem campo de turma (`TODO.md` 1.4) |
| Data da aula + Hora de Início | `starts_at` |
| Data da aula + Hora de Término | `ends_at` |
| Plano de aula (lista) | `lesson_plan_id` — opções de `GET /lesson-plans/`, em todas as páginas |
| — | `title`, obrigatório no `POST` e sem campo no design: o app envia o nome da disciplina; a edição não envia `title` |

- `POST /schedule/lessons/`; `PATCH /schedule/lessons/{id}/`.
- Depois de "Criar aula", o app volta para Minhas Aulas, no dia que estava selecionado (a resposta do `POST` não traz `id`); depois de "Salvar alterações", para Dados da aula.
- O término precisa ser depois do início, no mesmo dia. Na edição não há como tirar o plano pelo campo; isso é feito por "Desvincular" (`TODO.md` 5.34).
- Editar Aula aberta por link em aula cancelada: "Esta aula foi cancelada e não pode ser editada.", sem formulário ⚠️.

**Dados da aula** (`lessons/[id]/index.tsx`) — título da aula (`title`); lápis para editar; campos só de leitura (`ReadOnlyField`); "Plano Vinculado" com "Trocar Plano" e "Desvincular"; link "Cancelar esta aula".

- `GET /schedule/lessons/{id}/`; a aula que já está na lista em cache abre sem esperar a rede. "Vincular Plano", "Trocar Plano" e "Desvincular": `PATCH` com `lesson_plan_id` (novo id ou `null`).
- Aula sem plano: "Nenhum plano de aula vinculado." e o botão "Vincular Plano", que abre a mesma lista de "Trocar Plano" (`OptionListModal`; a lista aberta não foi desenhada ⚠️).
- O título do plano vinculado vem da lista de planos; `GET /lesson-plans/{id}/` não é chamado. Plano fora da lista: "Plano de aula indisponível" ⚠️.
- Modal "Tem certeza que deseja cancelar esta aula?" / "Esta ação cancelará a ocorrência na agenda. O plano de aula associado permanecerá preservado." / "Ok, Cancelar aula." → `PATCH` com `is_canceled: true`. O modal tem também o botão cinza "Manter aula", fora do design. O cabeçalho muda para "Cancelar Aula" enquanto o modal está aberto.
- Aula cancelada: marca "Cancelada", sem as ações de editar, vincular, trocar, desvincular e cancelar; depois de confirmar, a pessoa permanece em Dados da aula.
- "Excluir" (`DELETE /schedule/lessons/{id}/`) está fora, por decisão da usuária, até ela decidir (`TODO.md` 2.9); por isso o link não diz "Cancelar ou Excluir esta aula".

**Mockado** (`src/mocks/lessons.ts`, `TODO.md` 5.33): o filtro do dia, feito sobre as aulas já carregadas; o chip de tema do card, que é o título do plano vinculado (sem plano, sem chip); e o `title` do `POST`, que repete a disciplina.

⚠️ A confirmar: os pontos de design de `TODO.md` 2.26 (botões de plano, chip de tema, marca "Cancelada" e as demais escolhas provisórias).

## 5. Minhas Atividades (p. 8)

**Lista** — vazia: botão "Cadastrar Atividades" e título "Minhas Atividades". Com itens: "+ Nova atividade", filtros e `ActivityItem`.

- `GET /schedule/activities/` (paginada).

**Mockado:** filtros "Todas / Com aula / Avulsas" (a listagem não tem filtro).

**Cadastro / edição** — botão "Salvar".

| Campo no design | Campo da API |
|---|---|
| Título da atividade * | `title` |
| Vincular a uma aula (opcional) | `lesson_id` — ⚠️ a lista de aulas exige janela de datas; qual janela usar |
| Tipo: "Com aula" / "Avulsa" | Não é campo: decorre de `lesson_id` preenchido ou nulo |
| Data e hora | `starts_at` |
| Descrição (opcional) | `description` — ⚠️ **obrigatória na API** |

- O segundo grupo aparece rotulado "Tipo de atividade" por engano: usar "Data e horário" (p. 17).
- `POST /schedule/activities/`; `PATCH /schedule/activities/{id}/`.

**Detalhe** — título, aula e turma, horário, chip do tipo, descrição; "Concluída" / "Marcar como não concluída"; ações Editar, Excluir, Lembrete.

- Concluir: `PATCH` com `is_done`. Excluir: modal "Excluir esta atividade?" → `DELETE /schedule/activities/{id}/`.
- ⚠️ Não há `GET /schedule/activities/{id}/` na API: o detalhe vem do item já carregado na lista.

**Mockado:** ação "Lembrete" e modal "Lembrete ativado!". Não há endpoint de lembrete: quem decide quando notificar é o backend.

## 6. Agenda (p. 9)

- Resumo "Você possui o total de N aulas programadas para essa semana" → `count` de `GET /schedule/lessons/` na janela da semana. "Ver detalhes": ⚠️ destino não desenhado.
- Mês e `WeekStrip` com o dia atual em destaque; seta para avançar ⚠️ (semana ou mês).
- "Compromissos de hoje" e "Próximas aulas": cards de aula da mesma janela; tocar abre `lesson-plans/lessons/[id]`. ⚠️ Se atividades também entram em "Compromissos".
- É a tela que precisa abrir sem conexão (skill `offline-cache`).

## 7. Bem-Estar (p. 10)

**Implementado** na Fase 4, em 10 de outubro de 2026, com as decisões da usuária dessa data. Só rodou no Jest: nada foi visto em aparelho nem contra o backend (`TODO.md` 5.29). As diferenças em relação ao PDF estão em `TODO.md` 2.23. Os hooks ficam em `src/api/wellbeing.ts`; as quatro telas usam `useQueryScreenState` e `QueryStateView` para carregando, erro e sem conexão.

**Lista** (`wellbeing/index.tsx`) — "Categorias" em chips, com "Todos" na frente; "Cuidar de você também é parte do ensino."; conteúdo em destaque (`FeaturedWellbeingCard`); "Tópicos de saúde mental" com `WellbeingCard`; puxar para atualizar.

- `GET /wellbeing/categories/` (chips) e `GET /wellbeing/modules/` (`title`, `summary`, `category`, `media`). As duas listagens são buscadas em todas as páginas.
- Só categoria com `is_active: true` aparece.
- Filtro por categoria: feito no app, sobre a lista inteira, porque a listagem não aceita o filtro (`TODO.md` 1.6).
- Destaque: o primeiro módulo que a API devolve; ele não se repete nos cards. A duração e o botão de play só aparecem quando o módulo tem vídeo.
- Capa: a primeira mídia `IMAGE`, pela ordem de `position`; sem imagem, espaço reservado (`WellbeingCover`).
- Vazio: "Nenhum conteúdo de bem-estar disponível no momento." e, com filtro, "Nenhum conteúdo nesta categoria." (textos do app).

**Detalhe** (`wellbeing/[id]/index.tsx`) — capa, título, etiqueta da categoria, texto e bloco de mídias (`WellbeingAttachmentList`).

- `GET /wellbeing/modules/{id}/` (`body`, `media[]` com `kind`, `file`, `caption`, `position`). A URL de `file` vem pronta: o app nunca monta caminho de arquivo. O módulo que já está na lista em cache abre sem nova requisição enquanto o dado estiver no prazo.
- `body` é markdown: o app desenha o básico com `MarkdownText` (parágrafos, títulos, negrito, itálico e listas), sem biblioteca. O que fica de fora sai como texto (`TODO.md` 5.27).
- Bloco de mídias: uma linha "Vídeo – 5 min" por vídeo e "Material de apoio – PDF" por PDF, que abrem as telas abaixo; as imagens além da capa aparecem no próprio bloco, com a legenda.

**Vídeo** (`wellbeing/[id]/video/[mediaId].tsx`) — player dentro do app (`VideoPlayer`, sobre `expo-video`), título do módulo e o `caption` da mídia como instrução.

- Sem rede, o aviso "O vídeo precisa de conexão com a internet. Conecte-se para assistir." ocupa o lugar do player. Mídia que não existe no módulo: "Não encontramos este vídeo. Ele pode ter sido removido."
- ⚠️ O design tem um subtítulo em negrito que a API não entrega (`TODO.md` 1.6).

**PDF** (`wellbeing/[id]/pdf/[mediaId].tsx`) — `PdfPreviewCard` (nome, "PDF – 8 páginas • 2,4 MB" e miniatura ilustrativa com "1/8") e o botão "Abrir PDF".

- "Abrir PDF" abre a URL de `file` com `openBrowserAsync` do `expo-web-browser`. O app não lê o arquivo: não há biblioteca de PDF.
- O nome é o `caption` da mídia ou, sem ele, o título do módulo. Mídia que não existe no módulo: "Não encontramos este material. Ele pode ter sido removido."

**Mockado** (`src/mocks/wellbeing-media.ts`, `TODO.md` 5.26): duração do vídeo ("5 min"), número de páginas (8), tamanho ("2,4 MB") e página da miniatura do PDF, iguais para toda mídia (campos inexistentes na API). A miniatura é um ícone.

⚠️ A confirmar: o tipo do conteúdo em destaque ("– meditação"), que a API não tem, e os pontos de design de `TODO.md` 2.23.

## 8. Perfil (p. 11)

**Meu Perfil** — nome e e-mail no cabeçalho → `GET /auth/me/`; botão "Configurações"; "Histórico".

**Mockado:** foto, busca do histórico e a lista "Histórico" (não há endpoint de histórico; ⚠️ se ela deve ser alimentada por `GET /lesson-plans/`).

**Configurações** — "Alterar Senha", "Alterar Meus Dados", "Sobre o Aplicativo", "Versão", "Sair".

- "Versão": versão do app pela configuração do Expo, não texto fixo.
- "Sair": fluxo de logout da skill `auth-session` (`POST /auth/logout/`, desregistro do aparelho, limpeza).

**Mockado:** "Alterar Senha" e "Alterar Meus Dados" (sem endpoint).

**Sobre o Aplicativo** — conteúdo estático: "Desenvolvido por" (CESMAC/CITEC), professores e pesquisadores, desenvolvedores, designers, colaboração. ⚠️ Os nomes estão como "Nome" no design.

## Correções de texto (PDF p. 17)

| Onde | Usar |
|---|---|
| Cancelar aula | "agenda", "permanecerá" |
| Bem-Estar | "equilibrada", "escolhas", "você", "Equilíbrio" |
| Sobre o aplicativo | "Desenvolvedores" |
| Aulas | A data dos cards segue a data do seletor |
