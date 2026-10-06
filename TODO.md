# TODO — iara-mobile

Pendências levantadas ao cruzar o design do app (`docs/design/`, páginas 1 a 11) com a API do backend e com o estado atual deste repositório. Levantamento de 5 de outubro de 2026, atualizado em 6 de outubro de 2026. Item resolvido fica marcado com `[x]`.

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
- [ ] 2.2 Cores sem valor no PDF. Resolvido em parte: a usuária confirmou em 6 de outubro de 2026 o laranja (`destructive` e `status-error`, `#FD5E34`) e o verde claro (`surface-mint`, `#72CCC5`). As demais cores de `src/constants/theme.ts` que não estão no PDF foram medidas nas imagens das telas e seguem a confirmar (origem de cada uma em `.claude/skills/iara-app-ui/references/tokens.md`).
- [ ] 2.3 Tipografia. Resolvido em parte: a usuária confirmou a família **Albert Sans** e o estilo do título do cabeçalho (peso 500, 20px, altura de linha 100%, espaçamento entre letras -0,41%, alinhado à direita). Os demais tamanhos e pesos seguem a confirmar. A referência a `Spline Sans` saiu do `tailwind.config.js`.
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
- [ ] 2.17 Contraste: `text-muted` (`#B6B3C2`) sobre branco e branco sobre `primary` (`#0D9488`) parecem ficar abaixo de 4,5:1. É estimativa, não foi medido com ferramenta. Medir e, se confirmar, ajustar a cor com o design.

## 3. Divergências entre documentos

- [ ] 3.1 Vídeo e PDF de bem-estar: o design mostra player e prévia dentro do app; `architecture-mobile.md` §7.3 manda abrir no visualizador do sistema.
- [x] 3.2 Testes: o `CLAUDE.md` exige 90% de cobertura por arquivo novo; `architecture-mobile.md` §12 dizia para testar só onde há lógica. A §12 agora registra que vale a §5 do `CLAUDE.md`.
- [ ] 3.3 Nomes das rotas novas em `architecture-mobile.md` §2 (`lessons/`, `activities/`, `profile/settings`, `profile/about`, `enable-reminders` e as três de recuperação de senha): são proposta, a confirmar na implementação.
- [ ] 3.4 Nome do repositório: agora é `iara-mobile` (pasta, `package.json` e `app.json`). O `CLAUDE.md` e o `architecture-core.md` do repositório `iara-web` ainda dizem `professor-ia-mobile`, e o `scheme` do `app.json` continua `professoresiamobile`.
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
- [ ] 5.4 `src/api/` só tem `types.gen.ts`; não existem `src/auth/`, `src/push/` nem `src/lib/`. Em `src/app/` existem os grupos `(auth)` e `(app)` com `login.tsx` e `index.tsx`; as demais rotas de §2 da arquitetura ainda não foram criadas.
- [x] 5.5 Script `gen:api` criado e `src/api/types.gen.ts` gerado. O arquivo fica fora do Biome (`biome.json`).
- [ ] 5.6 Itens de configuração do `app.json` e do EAS: ver o checklist de `architecture-mobile.md` §14 (`projectId`, plugin `expo-notifications`, `bundleIdentifier`, `package`, `eas.json`). O plugin `expo-secure-store` já está no `app.json`.
- [ ] 5.7 A barra de cinco abas ainda não existe: `src/app/(app)/_layout.tsx` é um `Stack`. Ao criá-la, confirmar que o componente escolhido permite o círculo da aba ativa do design.
- [ ] 5.8 O PDF de design não está versionado, por decisão da usuária, e o nome do arquivo tem espaços (`IARA design app e gerenciador web.pdf`); no repositório web ele se chama `iara-design.pdf`.
- [x] 5.9 `README.md` do template substituído.
- [x] 5.10 Fonte **Albert Sans** instalada (`@expo-google-fonts/albert-sans`) e carregada no layout raiz, nos pesos 400, 500, 600 e 700. Falta conferir a renderização em aparelho ou emulador.
- [ ] 5.11 `bun run gen:api` ainda não foi executado contra o backend no ar. O `types.gen.ts` atual veio de um schema exportado offline no repositório web (`manage.py spectacular`, branch `docs/todo-frontend-status`); gerar de novo quando a API estiver acessível.
- [ ] 5.12 Ícone, splash e imagens de `assets/` ainda são do template do Expo (`icon.png`, `splash-icon.png`, `expo.icon`, `react-logo*.png`, `expo-logo.png`, `tabIcons/` e outros), assim como as cores de fundo do ícone e do splash no `app.json`.
- [ ] 5.13 Dependências herdadas do template que nenhum arquivo de `src/` importa hoje: `@expo/ui`, `expo-constants`, `expo-device`, `expo-font`, `expo-glass-effect`, `expo-image`, `expo-linking`, `expo-status-bar`, `expo-symbols`, `expo-system-ui`, `expo-web-browser`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`. Decidir quais ficam (a arquitetura prevê algumas; outras podem ser exigidas pelo Expo Router). Remover depende de autorização.
