# TODO — iara-mobile

Pendências levantadas ao cruzar o design do app (`docs/design/`, páginas 1 a 11) com a API do backend e com o estado atual deste repositório. Levantamento de 5 de outubro de 2026, atualizado em 6 de outubro de 2026. Item resolvido fica marcado com `[x]`. As fases de implementação do app estão na [seção 6](#6-fases-de-implementação-do-app).

**Regra enquanto a API não muda:** o app segue o design. O que o design mostra e a API ainda não tem fica **mockado** no app, isolado em um ponto só do código, até o item correspondente da seção 1 ser resolvido no backend.

## 1. Ajustes na API (backend)

Conferido contra o schema OpenAPI gerado no repositório `iara-web`. Cada item é algo que o design do app usa e a API não entrega hoje.

### 1.1 Autenticação e perfil

- [ ] Recuperação de senha: pedir o link por e-mail, reenviar e definir nova senha (telas "Esqueceu a senha?", "E-mail enviado" e "Nova senha"). Hoje não há endpoint, e `architecture-core.md` §11.6 deixa a recuperação fora do MVP — exige também provedor de e-mail (§11.7).
- [ ] Foto do usuário em `GET /auth/me/` (Início e Meu Perfil).
- [ ] Alterar senha com o usuário logado (Configurações → "Alterar Senha").
- [ ] Editar os próprios dados, por exemplo `PATCH /auth/me/` (Configurações → "Alterar Meus Dados").
- [ ] Histórico do perfil: lista do que o professor criou, com tipo, data de criação, busca, visualizar e excluir. Definir se é um endpoint novo ou a própria listagem de planos.

### 1.2 Início

- [ ] Resumo "Atividade do dia": os três números dos contadores. Definir o que cada um conta (ver 2.1) e se vêm de um endpoint de resumo.
- [ ] Lista de notificações para o sino do cabeçalho.

### 1.3 Planos de aula

- [ ] `duration_minutes` e `notes` são obrigatórios no `POST /lesson-plans/`, mas o design não pergunta nenhum dos dois. Tornar opcionais (ou com padrão no backend), ou incluir as perguntas no design.
- [ ] Lista de turmas para o campo "Selecione a turma". Hoje `grade` é texto livre e não há endpoint de opções.
- [ ] Busca e filtro por disciplina em `GET /lesson-plans/` (hoje só `page` e `page_size`).
- [ ] Quantidade de arquivos do plano ("3 Arquivos" no card).
- [ ] Percentual de progresso da geração ("Em Andamento 40%", "Concluído 100%"). Hoje só existe `status`.
- [ ] Documentar o formato de `content` do plano gerado. No schema ele não tem estrutura definida, o que impede montar a tela de detalhe.
- [ ] No schema, `POST /lesson-plans/` responde `201` com `LessonPlanCreate`, sem `id` nem `status`; `architecture-mobile.md` §7.1 conta com `202` e `{ id, status }`. Sem o `id` na resposta tipada, o app não consegue navegar para o plano criado.

### 1.4 Aulas

- [ ] Campo de turma na aula. O design tem "Turma" ("3º Médio B • Sala 14"); a API só tem `location`.
- [ ] `title` é obrigatório no `POST /schedule/lessons/` e o design não tem esse campo (só "Nome da disciplina"). Tornar opcional ou derivar no backend.
- [ ] Tema da aula, exibido como chip no card de "Minhas Aulas".
- [ ] `starts_after` e `starts_before` não estão no schema de `GET /schedule/lessons/` (só `page` e `page_size`). Como o `client.ts` é tipado pelo schema, passar a janela hoje é erro de compilação: trava as fases 6 e 8 até o backend publicar os parâmetros e o `gen:api` rodar de novo. Documentar também se os limites são inclusivos; `toUtcWindow` em `src/lib/dates.ts` usa 00:00:00.000 e 23:59:59.999.
- [ ] No schema, `POST /schedule/lessons/` responde com `LessonCreate`, sem `id`.

### 1.5 Atividades

- [ ] `description` é obrigatória no `POST /schedule/activities/`; no design ela é opcional.
- [ ] Filtro "Com aula" / "Avulsas" em `GET /schedule/activities/`.
- [ ] Lembrete por atividade (ação "Lembrete" e aviso "Lembrete ativado!"). Hoje o backend notifica por conta própria e não há endpoint para o professor ativar.
- [ ] `GET /schedule/activities/{id}/` para o detalhe da atividade (a superfície documentada só tem `PATCH` e `DELETE` nesse caminho).
- [ ] Forma de listar aulas para o campo "Vincular a uma aula" sem informar janela de datas, ou definir a janela a usar.

### 1.6 Bem-estar

- [ ] Filtro por categoria em `GET /wellbeing/modules/`.
- [ ] Marcar o conteúdo em destaque ("Respire", no topo da tela).
- [ ] Duração do vídeo ("5 min") em `WellbeingMedia`.
- [ ] Número de páginas e tamanho do PDF em `WellbeingMedia`.

### 1.7 Contrato geral

- [ ] Publicar o formato de erro (`error.code`, `error.message`, `error.details`, de `architecture-core.md` §7.9) no schema OpenAPI. Hoje o schema não tem resposta 4xx, e por isso o `src/api/client.ts` declara e valida esse formato com `zod`, por decisão da usuária em 6 de outubro de 2026. Quando o schema trouxer o erro, trocar pelo tipo gerado.

## 2. Decisões de design a confirmar

- [ ] 2.1 Início: o que cada contador de "Atividade do dia" conta. Dois têm o mesmo rótulo "Planos"; um deveria ser "Aulas" ou "Atividades" (PDF, p. 17).
- [ ] 2.2 Cores sem valor no PDF. Resolvido em parte: a usuária confirmou em 6 de outubro de 2026 o laranja (`destructive` e `status-error`, `#FD5E34`) e o verde claro (`surface-mint`, `#72CCC5`). As demais cores de `src/constants/theme.ts` que não estão no PDF foram medidas nas imagens das telas e seguem a confirmar (origem de cada uma em `.claude/skills/iara-app-ui/references/tokens.md`).
- [ ] 2.3 Tipografia. Resolvido em parte: a usuária confirmou a família **Albert Sans** e o estilo do título do cabeçalho (peso 500, 20px, altura de linha 100%, espaçamento entre letras -0,41%, alinhado à direita). Os demais tamanhos e pesos seguem a confirmar. A referência a `Spline Sans` saiu do `tailwind.config.js`.
- [ ] 2.4 Raios dos cards, campos e modais, a curva do cabeçalho e a escala de espaçamento.
- [ ] 2.5 Biblioteca de ícones.
- [ ] 2.6 Tela de detalhe do plano de aula gerado: não foi desenhada. Enquanto isso, a tela mostra conteúdo de exemplo com layout provisório (5.14).
- [ ] 2.7 Destino depois do "Ok, Entendi." no aviso de plano sendo criado.
- [ ] 2.8 Ações do menu (⋮) nos cards de plano.
- [ ] 2.9 Exclusão de aula: o link diz "Cancelar ou Excluir", mas só o cancelamento tem confirmação desenhada.
- [ ] 2.10 Agenda: destino de "Ver detalhes", se a seta avança semana ou mês, e se atividades entram em "Compromissos de hoje".
- [ ] 2.11 Quando a tela "Ativar lembretes" aparece e quando volta depois de "Agora Não".
- [ ] 2.12 Barra de abas só com ícones ou com rótulo de texto.
- [ ] 2.13 "Sobre o Aplicativo": os nomes ainda estão como "Nome".
- [ ] 2.14 Tela de edição de atividade: o design mostra a ação "Editar", mas não a tela.
- [ ] 2.15 Tema escuro: por enquanto só o claro. O `app.json` continua com `userInterfaceStyle: "automatic"`.
- [ ] 2.16 Correções de texto da página 17 do PDF: "agenda", "permanecerá", "equilibrada", "escolhas", "você", "Equilíbrio", "Desenvolvedores"; segundo grupo do cadastro de atividade como "Data e horário"; data dos cards de aula igual à do seletor.
- [ ] 2.17 Contraste: `text-muted` (`#B6B3C2`) sobre branco e branco sobre `primary` (`#0D9488`) parecem ficar abaixo de 4,5:1. É estimativa, não foi medido com ferramenta. Medir e, se confirmar, ajustar a cor com o design.
- [ ] 2.18 Agenda: se a semana começa no domingo ou na segunda. Por isso `src/lib/dates.ts` ainda não tem uma função de "janela da semana".

## 3. Divergências entre documentos

- [ ] 3.1 Vídeo e PDF de bem-estar: o design mostra player e prévia dentro do app; `architecture-mobile.md` §7.3 manda abrir no visualizador do sistema.
- [x] 3.2 Testes: o `CLAUDE.md` exige 90% de cobertura por arquivo novo; `architecture-mobile.md` §12 dizia para testar só onde há lógica. A §12 agora registra que vale a §5 do `CLAUDE.md`.
- [ ] 3.3 Nomes das rotas novas em `architecture-mobile.md` §2 (`lessons/`, `activities/`, `profile/settings`, `profile/about`, `enable-reminders` e as três de recuperação de senha): são proposta, a confirmar na implementação.
- [ ] 3.4 Nome do repositório: agora é `iara-mobile` (pasta, `package.json` e `app.json`). O `CLAUDE.md` e o `architecture-core.md` do repositório `iara-web` ainda dizem `professor-ia-mobile`. O `scheme` do `app.json` passou a `iara` em 7 de outubro de 2026.
- [ ] 3.5 `docs/claude-code-agents-guide.md` §9 descreve agentes `backend` e `frontend` e três skills de git; aqui os agentes são `git`, `docs` e `mobile`, e o `git` tem seis skills de referência.
- [ ] 3.6 A skill `/git` (`.claude/skills/git/SKILL.md`) cita a branch `homolog`, que não existe neste repositório.

## 4. Ambiente e ferramentas

- [x] 4.1 `bun` instalado na máquina de desenvolvimento.
- [x] 4.2 `bunx tsc --noEmit` falhava com erros de import de CSS. Os arquivos do template que importavam CSS foram removidos; o import de `global.css` em `src/app/_layout.tsx` depende do `expo-env.d.ts`, que é gerado (ver `docs/ci.md` §2).
- [x] 4.3 `bunx biome check .` falhava por causa da indentação de `.claude/settings.json`; o arquivo foi reformatado com tabs.
- [x] 4.4 O script `lint` do `package.json` agora é `biome check .`, e existe o script `typecheck`.
- [ ] 4.5 Aviso na instalação da ferramenta de teste: `incorrect peer dependency "react@19.2.3"`. Causa não investigada.
- [x] 4.6 `bun run test:coverage` terminava com erro por não haver teste; os arquivos de `src/` agora têm teste.
- [x] 4.7 CI criado em `.github/workflows/ci.yml` (ver `docs/ci.md`). Hooks de git locais continuam não existindo.
- [ ] 4.8 Não há proteção de branch no GitHub para `main` e `develop`. Passo a passo em `docs/ci.md` §6.
- [x] 4.9 O `.gitignore` agora cobre `.env`. Existe `.env.example` com `EXPO_PUBLIC_API_BASE_URL`.

## 5. Código e configuração do app

- [x] 5.1 Template do Expo removido de `src/`. Ficou o esqueleto: layouts raiz, `(auth)` e `(app)`, as rotas `login` e `index` com tela provisória, `components/ui/placeholder-screen.tsx` e `constants/theme.ts`.
- [x] 5.2 `tailwind.config.js` e `src/constants/theme.ts` têm os tokens do design, com os mesmos valores (conferido em `src/constants/theme.test.ts`).
- [x] 5.3 Pacotes de `architecture-mobile.md` §1 instalados, mais `@tanstack/react-query-persist-client` e `@hookform/resolvers`. Nenhum deles é usado em `src/` ainda.
- [ ] 5.4 `src/api/` tem `types.gen.ts`, `client.ts` e `query-keys.ts`, e `src/lib/` tem `dates.ts` e `query-client.ts`; não existem `src/auth/`, `src/push/` nem os hooks de recurso. Em `src/app/` existem os grupos `(auth)` e `(app)` com `login.tsx` e `index.tsx`; as demais rotas de §2 da arquitetura ainda não foram criadas.
- [x] 5.5 Script `gen:api` criado e `src/api/types.gen.ts` gerado. O arquivo fica fora do Biome (`biome.json`).
- [ ] 5.6 Itens de configuração do `app.json` e do EAS: ver o checklist de `architecture-mobile.md` §14. Feitos em 7 de outubro de 2026: `projectId` (projeto `@anabispo/iara-mobile` no EAS), `bundleIdentifier`, `package` e `eas.json`. Falta o plugin `expo-notifications` (fase 10). O perfil `development` do `eas.json` exige `expo-dev-client`, que ainda não é dependência do projeto.
- [ ] 5.7 A barra de cinco abas ainda não existe: `src/app/(app)/_layout.tsx` é um `Stack`. Ao criá-la, confirmar que o componente escolhido permite o círculo da aba ativa do design.
- [ ] 5.8 O PDF de design não está versionado, por decisão da usuária, e o nome do arquivo tem espaços (`IARA design app e gerenciador web.pdf`); no repositório web ele se chama `iara-design.pdf`.
- [x] 5.9 `README.md` do template substituído.
- [x] 5.10 Fonte **Albert Sans** instalada (`@expo-google-fonts/albert-sans`) e carregada no layout raiz, nos pesos 400, 500, 600 e 700. Falta conferir a renderização em aparelho ou emulador.
- [ ] 5.11 `bun run gen:api` ainda não foi executado contra o backend no ar. O `types.gen.ts` atual veio de um schema exportado offline no repositório web (`manage.py spectacular`, branch `docs/todo-frontend-status`); gerar de novo quando a API estiver acessível.
- [ ] 5.12 Ícone, splash e imagens de `assets/` ainda são do template do Expo (`icon.png`, `splash-icon.png`, `expo.icon`, `react-logo*.png`, `expo-logo.png`, `tabIcons/` e outros), assim como as cores de fundo do ícone e do splash no `app.json`.
- [ ] 5.13 Dependências herdadas do template que nenhum arquivo de `src/` importa hoje: `@expo/ui`, `expo-constants`, `expo-device`, `expo-font`, `expo-glass-effect`, `expo-image`, `expo-linking`, `expo-status-bar`, `expo-symbols`, `expo-system-ui`, `expo-web-browser`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`. Decidir quais ficam (a arquitetura prevê algumas; outras podem ser exigidas pelo Expo Router). Remover depende de autorização.
- [ ] 5.14 Geração de plano de aula mockada no app, por decisão da usuária em 6 de outubro de 2026: o envio de "Criar Plano com IARA", o acompanhamento do status e o detalhe do plano usam dado de exemplo em `src/mocks/` e não chamam a API. Falta integrar com `POST /lesson-plans/`, o polling de `architecture-mobile.md` §7.1 e `GET /lesson-plans/{id}/`; a integração depende dos itens de 1.3 (`duration_minutes` e `notes` obrigatórios, formato de `content`).
- [x] 5.15 Detecção de rede: `@react-native-community/netinfo` instalado com autorização da usuária em 6 de outubro de 2026 e ligado ao `onlineManager` em `src/lib/query-client.ts`. Sem rede a busca fica pausada e o cache continua legível; ao reconectar, ela roda de novo. Estado de rede desconhecido conta como online, e `isInternetReachable` é ignorado, porque a API pode estar em rede local sem internet.
- [ ] 5.16 Pendências da base da Fase 1, a resolver nas fases que as usam: `apiRequest` não aceita `AbortSignal`; `focusManager` não está ligado ao `AppState` (a pausa do polling em background depende disso); `query-keys.ts` só tem as quatro chaves de `architecture-mobile.md` §8; `clearPersistedCache()` com o provider montado deixa um cache vazio regravado na mesma chave; o envelope de erro é validado de forma estrita (`code` fora dos seis de `architecture-core.md` §7.9 ou `details` fora de `{ campo: string[] }` vira `UNEXPECTED_RESPONSE`).
- [ ] 5.17 A base da Fase 1 só rodou no Jest. Falta conferir em aparelho ou emulador (fuso do aparelho via `Intl` no Hermes) e contra o backend no ar (formato real do erro). A detecção de rede usa módulo nativo: só entra no app depois de um novo build nativo, e o comportamento ao desligar e religar a rede não foi conferido. Os tempos de cache em `src/lib/query-client.ts` (1 minuto de `staleTime`, 7 dias de cache persistido, 2 tentativas) foram confirmados pela usuária em 6 de outubro de 2026.

## 6. Fases de implementação do app

Plano de 6 de outubro de 2026. Item sem `[x]` é **planejado**, ainda não implementado. O ponto de partida é o esqueleto descrito em 5.1 e 5.2. As rotas e os arquivos citados são os de `architecture-mobile.md` §2; o conteúdo de cada tela está em `.claude/skills/iara-app-ui/references/screens.md`.

**Regras de acompanhamento:**

1. A ordem segue a dependência: cada fase usa o que a anterior entregou.
2. Uma fase está concluída quando todos os itens estão marcados e a definição de pronto do `CLAUDE.md` §9 passa, com teste e 90% de cobertura por arquivo novo (§5).
3. "Depende de" lista o que precisa de resposta antes do item correspondente. A decisão em aberto trava só esse item, não a fase.
4. "Mockado" é o que a fase entrega com dado de exemplo em `src/mocks/`, até o item da seção 1 ser resolvido no backend.
5. Ao concluir uma fase, atualize a tabela abaixo e os itens das seções 2 a 5 que ela resolveu.

| Fase | Entrega | Estado |
|---|---|---|
| 1 | Base técnica e primeiro build | Concluída em 7 de outubro de 2026 |
| 2 | Layout e componentes base | Não iniciada |
| 3 | Sessão e login | Não iniciada |
| 4 | Bem-Estar | Não iniciada |
| 5 | Planos de aula | Não iniciada |
| 6 | Aulas | Não iniciada |
| 7 | Atividades | Não iniciada |
| 8 | Agenda e leitura offline | Não iniciada |
| 9 | Início e Perfil | Não iniciada |
| 10 | Notificações push | Não iniciada |
| 11 | Fechamento e entrega | Não iniciada |

### Fase 1 — Base técnica e primeiro build

O que toda tela com dado vai usar, sem tela nova.

**Feito em 6 de outubro de 2026**, na branch `feat/phase-1-foundation`. `bunx biome check .`, `bunx tsc --noEmit` e `bun run test:coverage` passam, com 113 testes e 100% de cobertura em todos os arquivos de `src/`. Só rodou no Jest (5.17).

- [x] `src/lib/dates.ts`, único ponto de conversão de data: `toLocal` e `shortTime` (UTC → fuso do aparelho, hora em pt-BR), `toUtcIso` (data local → UTC para enviar à API) e `toUtcWindow` (janela de datas da listagem de aulas). Fuso do aparelho por decisão da usuária.
- [x] `src/api/client.ts`: `apiRequest` monta a URL de `EXPO_PUBLIC_API_BASE_URL` e tem caminho, parâmetros, corpo e resposta tipados pelo `types.gen.ts`. Todo erro vira `ApiError`, com o formato da API validado por `zod` (1.7); falha de rede vira `NETWORK_UNAVAILABLE` e resposta fora do contrato, `UNEXPECTED_RESPONSE`.
- [x] Ponto de ligação da sessão no `client.ts`: `bindApiAuth` recebe quem fornece o token e quem trata o 401, e a requisição é reenviada uma vez depois do refresh. Sem ligação, sai sem Bearer; a fase 3 faz a ligação.
- [x] `src/api/query-keys.ts`, com as quatro chaves de `architecture-mobile.md` §8.
- [x] `src/lib/query-client.ts`: cache persistido em `AsyncStorage` (1 minuto de `staleTime`, 7 dias de cache, 2 tentativas só para falha de rede e erro interno), `clearPersistedCache` para o logout e mutações que falham na hora sem rede, sem fila de escrita.
- [x] Provider do cache montado em `src/app/_layout.tsx`, com teste de que o cache é restaurado ao abrir o app e gravado quando chega dado novo.
- [x] Detecção de rede com `@react-native-community/netinfo` (5.15).
- [x] Mocks de módulo nativo para o Jest em `__mocks__/`: `AsyncStorage` e `NetInfo`, reexportando os mocks dos próprios pacotes.

**Itens de build, feitos em 7 de outubro de 2026.** Não são código: preparam o app para virar um arquivo instalável (APK), gerado pelo EAS, o serviço de build do Expo.

- [x] Identificadores do app definidos e congelados no `app.json` em 7 de outubro de 2026, por escolha da usuária: `package` do Android e `bundleIdentifier` do iOS são `br.edu.cesmac.iara`, e o `scheme` é `iara`. Mudar o `package` depois do primeiro build faz o Android tratar como outro app.
- [x] `eas.json` criado e primeiro `eas build -p android --profile preview` concluído no projeto `@anabispo/iara-mobile`, sem erro de configuração e em cerca de 19 minutos, sem espera perceptível em fila. Um segundo build, do commit `c5edd85`, já traz o `scheme` `iara` e as dependências atualizadas, e levou cerca de 18 minutos; é o APK que vale. Nenhum dos dois foi instalado em aparelho (5.17). Sem `EXPO_PUBLIC_API_BASE_URL`, que não vai para o EAS pelo `.env`: configurar no EAS antes de um build que fale com o backend.

O próximo build só é obrigatório na fase 10 (push exige build em aparelho físico) e na fase 11 (APK final); a detecção de rede também só vale em build nativo.

**Depende de:** 3.4 e 5.6 (identificadores e projeto no EAS). Pendências que a fase deixou: 1.3 e 1.4 (schema), 1.7, 2.18, 5.16 e 5.17.

### Fase 2 — Layout e componentes base

A moldura do design e as peças que as telas repetem.

- [ ] `TabBar`: cinco abas em `src/app/(app)/_layout.tsx`, com o círculo da aba ativa (5.7).
- [ ] Rotas das cinco abas criadas com tela provisória.
- [ ] `CurvedHeader` e `Screen`: cabeçalho curvo e moldura com área segura (`references/layout.md`).
- [ ] Primitivos de `references/components.md` em `src/components/ui/`: `Button`, `TextField`, `PasswordField`, `SelectField`, `DateField`, `TimeField`, `Chip`, `IconButton`, `ConfirmModal`, `EmptyState` e `SectionTitle`.
- [ ] Estados de tela que faltam nos primitivos: carregando, erro e sem conexão.

**Depende de:** 2.3, 2.4, 2.5, 2.12 e 2.17. A biblioteca de ícones é dependência nova e precisa de aprovação.

### Fase 3 — Sessão e login

- [ ] `src/auth/token-storage.ts`, com os tokens em `expo-secure-store`.
- [ ] `src/auth/refresh-queue.ts` ligado ao `client.ts`: fila única de refresh no 401.
- [ ] `src/auth/auth-context.tsx` e auth gate no layout raiz.
- [ ] Tela de login com `react-hook-form` e `zod`, com o erro da API levado ao campo.
- [ ] Logout com limpeza completa da sessão e do cache.
- [ ] Telas `forgot-password`, `email-sent` e `new-password`.
- [ ] Login conferido contra o backend local pelo IP da LAN.

**Depende de:** 3.3; comportamento para usuário `ADMIN`, ainda não definido (`screens.md` §1).
**Mockado:** recuperação de senha inteira (1.1).

### Fase 4 — Bem-Estar

Primeiro recurso real, só de leitura: valida a camada de API de ponta a ponta.

- [ ] `src/api/wellbeing.ts`.
- [ ] Lista: chips de categoria, conteúdo em destaque e cards.
- [ ] Detalhe: imagem, texto e linhas de mídia.

**Depende de:** 3.1 (vídeo e PDF dentro do app ou no visualizador do sistema); 1.6 (filtro por categoria e destaque).
**Mockado:** duração do vídeo, número de páginas e tamanho do PDF (1.6).

### Fase 5 — Planos de aula

- [ ] `src/api/lesson-plans.ts`: listar e excluir.
- [ ] `src/components/plan-status-badge.tsx`.
- [ ] Lista "Meus Planos de Aula", paginada, com os atalhos para aulas e atividades.
- [ ] "Criar Plano com IARA": conversa, envio simulado e modal de plano sendo criado.
- [ ] Acompanhamento da geração com status simulado, no mesmo formato de hook do polling de `architecture-mobile.md` §7.1.
- [ ] Detalhe do plano com conteúdo de exemplo.

**Depende de:** 2.6, 2.7 e 2.8; 1.3 (lista de turmas). O layout do detalhe do plano é provisório até a 2.6.
**Mockado:** a geração inteira — criar, acompanhar o status e detalhar o plano (5.14); busca, filtro por disciplina, quantidade de arquivos e percentual de progresso (1.3).

### Fase 6 — Aulas

- [ ] Hooks de aulas em `src/api/schedule.ts`.
- [ ] `src/components/lesson-card.tsx`.
- [ ] "Minhas Aulas", com o seletor de data.
- [ ] Nova aula e edição, com o vínculo ao plano de aula.
- [ ] Dados da aula: trocar e desvincular plano, cancelar com modal de confirmação.

**Depende de:** 2.9; 1.4 (campo de turma, `title` obrigatório e tema do card).

### Fase 7 — Atividades

- [ ] Hooks de atividades em `src/api/schedule.ts`.
- [ ] `src/components/activity-item.tsx`.
- [ ] "Minhas Atividades", vazia e com itens.
- [ ] Cadastro e edição, com o vínculo opcional a uma aula.
- [ ] Detalhe: concluir, desfazer e excluir com modal de confirmação.

**Depende de:** 2.14; 1.5 (`description` obrigatória, detalhe por id e janela de datas para listar aulas).
**Mockado:** filtros "Todas / Com aula / Avulsas" e a ação "Lembrete" (1.5).

### Fase 8 — Agenda e leitura offline

- [ ] Tela Agenda: resumo da semana, faixa de dias, "Compromissos de hoje" e "Próximas aulas".
- [ ] Agenda abrindo sem conexão a partir do cache persistido.
- [ ] Aviso de que criar e editar exigem conexão, nas telas das fases 5 a 7.

**Depende de:** 2.10.

### Fase 9 — Início e Perfil

Telas que juntam o que as fases anteriores já buscam.

- [ ] Início: saudação, "Criar Plano com IARA", "Planos recentes", "Cuide-se" e "Atividade do dia".
- [ ] Meu Perfil: nome, e-mail e "Histórico".
- [ ] Configurações: versão lida da configuração do Expo e "Sair".
- [ ] Sobre o Aplicativo.

**Depende de:** 2.1 e 2.13; 1.1 e 1.2.
**Mockado:** foto, sino de notificações, contadores, histórico, "Alterar Senha" e "Alterar Meus Dados" (1.1 e 1.2).

### Fase 10 — Notificações push

- [ ] Plugin `expo-notifications` e `extra.eas.projectId` no `app.json` (5.6).
- [ ] `src/api/push-devices.ts` e `src/push/register-device.ts`: token registrado a cada login.
- [ ] `src/push/notification-handlers.ts`: deep link ao tocar na notificação.
- [ ] Tela "Ativar lembretes" (`enable-reminders`).
- [ ] Desregistro do aparelho no logout.
- [ ] Development build com push conferido em aparelho físico.

**Depende de:** 2.11; projeto no EAS (fase 1).

### Fase 11 — Fechamento e entrega

- [ ] `bun run gen:api` contra o backend no ar e ajuste do que mudar (5.11).
- [ ] Geração de plano de aula integrada à API no lugar do mock (5.14).
- [ ] Mocks trocados pela API nos itens da seção 1 já resolvidos; o que sobrar fica listado aqui.
- [ ] Ícone, splash e imagens do app no lugar dos do template (5.12); `userInterfaceStyle` decidido (2.15).
- [ ] Dependências sem uso resolvidas (5.13).
- [ ] Cada tela comparada com a página do PDF, com as correções de texto da 2.16.
- [ ] Revisão de acessibilidade: rótulos, área de toque de 44pt e contraste (2.17).
- [ ] APK final com `eas build -p android --profile preview`.
