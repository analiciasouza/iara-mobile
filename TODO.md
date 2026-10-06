# TODO — professores-ia-mobile

Pendências levantadas ao cruzar o design do app (`docs/design/`, páginas 1 a 11) com a API do backend e com o estado atual deste repositório. Levantamento de 5 de outubro de 2026.

**Regra enquanto a API não muda:** o app segue o design. O que o design mostra e a API ainda não tem fica **mockado** no app, isolado em um ponto só do código, até o item correspondente da seção 1 ser resolvido no backend.

## 1. Ajustes na API (backend)

Conferido contra o schema OpenAPI gerado no repositório `professores-ia-web`. Cada item é algo que o design do app usa e a API não entrega hoje.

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

### 1.4 Aulas

- [ ] Campo de turma na aula. O design tem "Turma" ("3º Médio B • Sala 14"); a API só tem `location`.
- [ ] `title` é obrigatório no `POST /schedule/lessons/` e o design não tem esse campo (só "Nome da disciplina"). Tornar opcional ou derivar no backend.
- [ ] Tema da aula, exibido como chip no card de "Minhas Aulas".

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

## 2. Decisões de design a confirmar

- [ ] 2.1 Início: o que cada contador de "Atividade do dia" conta. Dois têm o mesmo rótulo "Planos"; um deveria ser "Aulas" ou "Atividades" (PDF, p. 17).
- [ ] 2.2 Cores sem valor no PDF: "Verde claro", "Laranja/vermelho", as cores dos chips de status, dos contadores e do bloco "6 Aulas".
- [ ] 2.3 Tipografia: família, tamanhos e pesos. O `tailwind.config.js` cita `Spline Sans`, mas a fonte não está instalada.
- [ ] 2.4 Raios dos cards, campos e modais, a curva do cabeçalho e a escala de espaçamento.
- [ ] 2.5 Biblioteca de ícones.
- [ ] 2.6 Tela de detalhe do plano de aula gerado: não foi desenhada.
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

## 3. Divergências entre documentos

- [ ] 3.1 Vídeo e PDF de bem-estar: o design mostra player e prévia dentro do app; `architecture-mobile.md` §7.3 manda abrir no visualizador do sistema.
- [ ] 3.2 Testes: o `CLAUDE.md` exige 90% de cobertura por arquivo novo; `architecture-mobile.md` §12 diz para testar só onde há lógica e trata teste de tela como baixa prioridade. Hoje vale o `CLAUDE.md`; a §12 não foi atualizada.
- [ ] 3.3 Nomes das rotas novas em `architecture-mobile.md` §2 (`lessons/`, `activities/`, `profile/settings`, `profile/about`, `enable-reminders` e as três de recuperação de senha): são proposta, a confirmar na implementação.
- [ ] 3.4 Nome do repositório: `architecture-mobile.md` e o `CLAUDE.md` do repositório web dizem `professor-ia-mobile`; a pasta e o `package.json` usam `professores-ia-mobile`.
- [ ] 3.5 `docs/claude-code-agents-guide.md` §9 descreve agentes `backend` e `frontend` e três skills de git; aqui os agentes são `git`, `docs` e `mobile`, e o `git` tem seis skills de referência.
- [ ] 3.6 A skill `/git` (`.claude/skills/git/SKILL.md`) cita a branch `homolog`, que não existe neste repositório.

## 4. Ambiente e ferramentas

- [ ] 4.1 `bun` não está instalado na máquina de desenvolvimento. Os comandos do projeto e do agente `mobile` (`bunx`, `bun run`) dependem dele.
- [ ] 4.2 `bunx tsc --noEmit` falha com três erros de import de CSS: `global.css` em `src/app/_layout.tsx` e em `src/constants/theme.ts`, e `animated-icon.module.css` em `src/components/animated-icon.web.tsx`.
- [ ] 4.3 `bunx biome check .` falha por causa da indentação de `.claude/settings.json` (espaços em vez de tabs).
- [ ] 4.4 O script `lint` do `package.json` chama `expo lint`, mas o projeto usa Biome. O `CLAUDE.md` usa `biome check` e a arquitetura cita `biome ci`.
- [ ] 4.5 Aviso na instalação da ferramenta de teste: `incorrect peer dependency "react@19.2.3"`. Causa não investigada.
- [ ] 4.6 `bun run test:coverage` termina com erro enquanto nenhum arquivo de `src/` tiver teste.
- [ ] 4.7 Não há CI nem hooks de git: nada roda Biome, `tsc` ou testes automaticamente.
- [ ] 4.8 Não há proteção de branch no GitHub para `main` e `develop`.
- [ ] 4.9 O `.gitignore` cobre `.env*.local`, mas não um `.env` simples.

## 5. Código e configuração do app

- [ ] 5.1 `src/` ainda é o template do Expo: duas abas ("Home" e "Explore"), telas de exemplo e componentes sem uso no design (`hint-row`, `web-badge`, `external-link`).
- [ ] 5.2 `tailwind.config.js` tem as cores de exemplo `teste` e `teste2`; `src/constants/theme.ts` tem as cores do template.
- [ ] 5.3 Nenhum pacote da lista "A adicionar" de `architecture-mobile.md` §1 está instalado (TanStack Query, persister, AsyncStorage, SecureStore, Notifications, react-hook-form, zod, date-fns, openapi-typescript). Cada instalação depende de autorização.
- [ ] 5.4 Não existem `src/api/`, `src/auth/`, `src/push/` nem `src/lib/`, e os arquivos de rota de §2 da arquitetura ainda não foram criados.
- [ ] 5.5 Falta o script `gen:api` e o `src/api/types.gen.ts` gerado do schema do backend.
- [ ] 5.6 Itens de configuração do `app.json` e do EAS: ver o checklist de `architecture-mobile.md` §14 (`projectId`, plugins, `bundleIdentifier`, `package`, `eas.json`).
- [ ] 5.7 A barra de abas atual usa `NativeTabs`; confirmar se ela permite o círculo da aba ativa do design antes de trocar o componente.
- [ ] 5.8 O PDF de design não está versionado e o nome do arquivo tem espaços (`IARA design app e gerenciador web.pdf`); no repositório web ele se chama `iara-design.pdf`.
- [ ] 5.9 O `README.md` ainda é o do template do `create-expo-app`.
