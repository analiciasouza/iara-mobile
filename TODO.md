# TODO — iara-mobile

Pendências levantadas ao cruzar o design do app (`docs/design/`, páginas 1 a 11) com a API do backend e com o estado atual deste repositório. Levantamento de 5 de outubro de 2026, atualizado em 10 de outubro de 2026. Item resolvido fica marcado com `[x]`. As fases de implementação do app estão na [seção 6](#6-fases-de-implementação-do-app).

**Regra enquanto a API não muda:** o app segue o design. O que o design mostra e a API ainda não tem fica **mockado** no app, isolado em um ponto só do código, até o item correspondente da seção 1 ser resolvido no backend.

## 1. Ajustes na API (backend)

Conferido contra o schema OpenAPI gerado no repositório `iara-web`. Cada item é algo que o design do app usa e a API não entrega hoje.

### 1.1 Autenticação e perfil

- [ ] Recuperação de senha: pedir o link por e-mail, reenviar e definir nova senha (telas "Esqueceu a senha?", "E-mail enviado" e "Nova senha"). Hoje não há endpoint, e `architecture-core.md` §11.6 deixa a recuperação fora do MVP — exige também provedor de e-mail (§11.7).
- [ ] Política de senha da "Nova senha": o design exige mínimo de 8 caracteres, uma letra maiúscula, uma minúscula, um número e um caractere especial. O backend precisa validar as mesmas regras e definir o que conta como caractere especial. No app, `src/lib/password-rules.ts` aceita qualquer caractere que não seja letra, número ou espaço (2.22) e só dá retorno enquanto a pessoa digita.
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

- [ ] Filtro por categoria em `GET /wellbeing/modules/`. Enquanto isso, por decisão da usuária em 10 de outubro de 2026, o app busca todas as páginas de módulos (`fetchAllPages` em `src/api/wellbeing.ts`) e filtra na tela.
- [ ] Marcar o conteúdo em destaque ("Respire", no topo da tela). Enquanto isso, por decisão da usuária em 10 de outubro de 2026, o destaque é o primeiro módulo que a API devolve, e ele não se repete nos cards.
- [ ] Duração do vídeo ("5 min") em `WellbeingMedia`. Enquanto isso, o app mostra "5 min" para todo vídeo (mock, 5.26).
- [ ] Número de páginas e tamanho do PDF em `WellbeingMedia`. Enquanto isso, o app mostra 8 páginas e "2,4 MB" para todo PDF (mock, 5.26).
- [ ] O backend de desenvolvimento não serve `/media/`. Conferido em 10 de outubro de 2026 no `iara-web` (branch `develop`, `apps/backend/`): `config/settings/dev.py` define `MEDIA_URL = "media/"` e `MEDIA_ROOT = BASE_DIR / "media"`, com `FileSystemStorage`, mas `config/urls.py` não tem rota para `MEDIA_URL` (falta `static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)`), e o `runserver` não entrega os arquivos enviados. Efeito: o `file` de `WellbeingMedia` (imagem, vídeo e PDF) vem na API como URL do próprio backend em `/media/wellbeing/...`, e essa URL deve responder 404 em desenvolvimento. É leitura do código: ainda não foi testado em aparelho. Ajuste esperado: servir `/media/` em desenvolvimento (em `config/urls.py`, só com `DEBUG`), ou apontar o storage para um serviço que sirva os arquivos. Em produção o storage segue pendente: `config/settings/prod.py` diz que `STORAGES` fica para quando a infraestrutura for definida.
- [ ] Não há campo de capa no módulo: `WellbeingModule` só tem a lista `media`. Por decisão da usuária em 10 de outubro de 2026, o app usa como capa a primeira mídia `IMAGE`, pela ordem de `position` (`coverImageOf` em `src/lib/wellbeing-media.ts`); módulo sem imagem mostra um espaço reservado.
- [ ] Documentar no schema que `body` é markdown. Hoje o schema só diz que é texto; a informação está em um comentário de `wellbeing/models.py` do `iara-web`, segundo a usuária em 10 de outubro de 2026 (não conferido a partir deste repositório). O app interpreta markdown básico (5.27).
- [ ] `GET /wellbeing/categories/` devolve também categoria com `is_active: false`. O app esconde essas categorias, nos chips e na etiqueta do conteúdo. A confirmar se o backend deve filtrar.
- [ ] Faltam dois dados que o design mostra: o tipo ou rótulo do conteúdo em destaque ("– meditação", depois da duração) e o subtítulo em negrito da tela de vídeo. O app mostra só a duração no destaque e usa o `caption` da mídia como instrução na tela de vídeo (2.23).

### 1.7 Contrato geral

- [ ] Publicar o formato de erro (`error.code`, `error.message`, `error.details`, de `architecture-core.md` §7.9) no schema OpenAPI. Hoje o schema não tem resposta 4xx, e por isso o `src/api/client.ts` declara e valida esse formato com `zod`, por decisão da usuária em 6 de outubro de 2026. Quando o schema trouxer o erro, trocar pelo tipo gerado.
- [ ] O 401 de `POST /auth/token/` (credencial inválida) e de `POST /auth/token/refresh/` (refresh vencido ou revogado) precisa vir no envelope de erro de `architecture-core.md` §7.9, com `code` `UNAUTHENTICATED`. O app reconhece os dois casos por esse `code`; se a resposta vier no formato padrão do SimpleJWT, fora do envelope, o `src/api/client.ts` devolve `UNEXPECTED_RESPONSE`, o login mostra a mensagem genérica e o refresh recusado não desloga. Conferido em 10 de outubro de 2026 só para a credencial inválida do login, que veio no envelope; o refresh recusado segue sem conferência (5.22). Documentar também se `POST /auth/logout/` exige Bearer; o app envia.

## 2. Decisões de design a confirmar

- [ ] 2.1 Início: o que cada contador de "Atividade do dia" conta. Dois têm o mesmo rótulo "Planos"; um deveria ser "Aulas" ou "Atividades" (PDF, p. 17).
- [ ] 2.2 Cores sem valor no PDF. Resolvido em parte: a usuária confirmou em 6 de outubro de 2026 o laranja (`destructive` e `status-error`, `#FD5E34`) e o verde claro (`surface-mint`, `#72CCC5`) e, em 8 de outubro de 2026, três cores novas: `neutral` `#535757` (botão cinza "Cancelar" do modal) e `border` `#E0E0E0` (borda dos campos e linha do topo da barra de abas), medidas no PDF, e `scrim` `#131B2E80` (a cor `text` a 50%, película dos modais). As demais cores de `src/constants/theme.ts` que não estão no PDF foram medidas nas imagens das telas e seguem a confirmar (origem de cada uma em `.claude/skills/iara-app-ui/references/tokens.md`).
- [ ] 2.3 Tipografia. Resolvido para os primitivos. Vieram do Figma a família **Albert Sans** e o título do cabeçalho (peso 500, 20px, altura de linha 100%, espaçamento entre letras -0,41%, alinhado à direita). Em 8 de outubro de 2026 a usuária confirmou `title` 18/24 semibold, `body` 16/24 regular, `button` 16/20 semibold, `label` 14/20 medium, `input` 14/20 regular e `caption` 12/16 regular. Esses seis **não vêm do Figma**: o tamanho foi estimado pela altura das letras no PDF, calibrada no título de 20px, e a altura de linha é proposta. Estilo que as próximas telas exigirem fora desses segue a confirmar.
- [x] 2.4 Raios, curva do cabeçalho e espaçamento, medidos no PDF e confirmados pela usuária em 8 de outubro de 2026: raio 8 no campo (`rounded-field`), 12 em card, bloco de formulário e modal (`rounded-card`) e pílula `rounded-full`; grupo `Sizes` de `theme.ts`: `field` 44, `button` 48, `tab-bar` 64, `tab-indicator` 44, `icon` 24, `header` 88 (abaixo da área segura), `header-curve` 20 e `touch` 44. No PDF a curva varia entre 17 (telas de Aulas) e 27 (Atividades). Escala de espaçamento inalterada; margem lateral das telas de 32 (`px-five`).
- [x] 2.5 Ícones: Lucide (`lucide-react-native`) sobre `react-native-svg`, por decisão da usuária em 8 de outubro de 2026, com um import por ícone (`lucide-react-native/icons/<nome>`). O Lucide não tem lótus (2.20).
- [ ] 2.6 Tela de detalhe do plano de aula gerado: não foi desenhada. Enquanto isso, a tela mostra conteúdo de exemplo com layout provisório (5.14).
- [ ] 2.7 Destino depois do "Ok, Entendi." no aviso de plano sendo criado.
- [ ] 2.8 Ações do menu (⋮) nos cards de plano.
- [ ] 2.9 Exclusão de aula: o link diz "Cancelar ou Excluir", mas só o cancelamento tem confirmação desenhada.
- [ ] 2.10 Agenda: destino de "Ver detalhes", se a seta avança semana ou mês, e se atividades entram em "Compromissos de hoje".
- [ ] 2.11 Quando a tela "Ativar lembretes" aparece e quando volta depois de "Agora Não".
- [x] 2.12 Barra de abas só com ícones, com rótulo acessível em cada aba (decisão da usuária em 8 de outubro de 2026).
- [ ] 2.13 "Sobre o Aplicativo": os nomes ainda estão como "Nome".
- [ ] 2.14 Tela de edição de atividade: o design mostra a ação "Editar", mas não a tela.
- [ ] 2.15 Tema escuro: por enquanto só o claro. O `app.json` continua com `userInterfaceStyle: "automatic"`.
- [ ] 2.16 Correções de texto da página 17 do PDF: "agenda", "permanecerá", "equilibrada", "escolhas", "você", "Equilíbrio", "Desenvolvedores"; segundo grupo do cadastro de atividade como "Data e horário"; data dos cards de aula igual à do seletor. Na Fase 4 (Bem-Estar), só "você" aparece em texto fixo do app ("Cuidar de você também é parte do ensino."); "Equilíbrio", "equilibrada" e "escolhas" são conteúdo que vem do backend (nome de categoria e texto de módulo), e a correção deles não é do app.
- [ ] 2.17 Contraste, medido (WCAG 2.x) e resolvido em parte em 8 de outubro de 2026. `text-muted` `#B6B3C2` dava 2,06:1 sobre branco e 1,86:1 sobre `surface-form` e passou a `#6B6880` (5,36:1 e 4,86:1); branco sobre `primary` `#0D9488` dava 3,74:1, e `primary` passou a `#0B7F75` (4,88:1). O PDF documenta `#0D9488`: o app diverge dele de propósito. Continuam abaixo de 4,5:1 e sem troca, por decisão da usuária: branco sobre `destructive` `#FD5E34` (3,08:1) e texto `destructive` sobre branco. Ícone branco sobre o círculo `accent` da aba ativa dá 3,00:1, no limite exigido para ícone.
- [ ] 2.18 Agenda: se a semana começa no domingo ou na segunda. Por isso `src/lib/dates.ts` ainda não tem uma função de "janela da semana".
- [ ] 2.19 Estados que o design não desenhou e a Fase 2 entregou com visual provisório: desabilitado e pressionado (botão) e foco, erro e desabilitado (caixa do campo) não mudam a aparência, e o botão desabilitado parece habilitado; `Skeleton` usa a cor `border`, é estático e tem alturas emprestadas do espaçamento; o aviso sem conexão usa fundo `status-warning`; a lista aberta do `SelectField` abre em cartão centralizado, e não há como limpar a seleção de um campo opcional; o modal do seletor de data e hora no iOS ("Confirmar"/"Cancelar") é desenho próprio.
- [ ] 2.20 Diferenças entre os componentes da Fase 2 e o PDF: aba Bem-Estar com o ícone `sprout` no lugar do lótus; círculo branco com sombra da aba Início inativa não feito; chip de filtro selecionado com texto `text` sobre `accent` (5,71:1; o PDF usa branco, 3,00:1); `ConfirmModal` em cartão `surface-form` sobre película `scrim` escura, sem desfoque e sem `expo-blur` (decisão da usuária em 8 de outubro de 2026; o PDF mostra fundo claro desfocado), com ícone de 24px (o PDF mostra bem maior), mensagem na cor `text` (o PDF parece mais claro) e botões sem sombra; variante `text` do `Button` só em `primary` (o PDF tem botões de texto em `error`, `destructive` e `link`); seta do `SelectField` sempre `chevron-down` (o PDF alterna com triângulo); borda `border` sobre branco com contraste de cerca de 1,3:1 como contorno de campo.
- [ ] 2.21 Moldura e mensagens: no `CurvedHeader` o conteúdo extra fica abaixo da linha do título, e o avatar da IARA ao lado da seta ("Criar Plano com IARA") vai exigir outro espaço; o `Screen` não aplica espaçamento vertical entre a curva e o conteúdo (valor não definido); a barra de status clara é declarada dentro do `CurvedHeader`, e a escura das telas de autenticação, em `src/components/auth-screen.tsx` (resolvido na Fase 3); os textos de `src/lib/api-error-message.ts` por `code` são do app (só o de `RATE_LIMITED` vem de `architecture-mobile.md`), e a mensagem do backend tem precedência sobre eles.
- [ ] 2.22 Telas de autenticação da Fase 3, o que diverge do PDF ou não foi desenhado: o logotipo, que era o texto provisório "IARA", passou em 10 de outubro de 2026 a ser a imagem `assets/images/iara-logo.png` (com `@2x` e `@3x`), fornecida pela usuária e exibida por `src/components/auth-screen.tsx` em Login e "Esqueceu a senha?" — a confirmar a medida, porque 207 x 63 (`logo-width` e `logo-height`) é o tamanho do export 1x, não uma medida informada do Figma, e a margem vertical de 24 em cima e embaixo, que é escolha do app; a ilustração do envelope é o ícone `mail-open` de 24px; o `FormAlert` é só texto, nas variantes `error` e `success`, sem desenho; o título "Email enviado" e "Não recebeu o email?" seguem a grafia do PDF, enquanto o `screens.md` diz "E-mail enviado"; a frase do PDF "Por favor, verifique sua caixa de entrada e clique no link para ativar sua conta." foi mantida, embora soe errada para redefinição de senha; Nova senha usa campos de texto oculto sem o olho, como no PDF; o checklist da senha tem ícone na cor `link`, `circle` no item pendente e `circle-check` no atendido (o PDF só mostra o atendido); há o ícone `info` antes de "Esqueci minha senha"; os avisos "Link reenviado. Confira sua caixa de entrada." e "Senha alterada. Entre com a nova senha." não foram desenhados; os títulos usam `title` e o texto de apoio, `caption`; "Clique aqui para reenviar" ficou sem itálico (não há fonte itálica carregada); caractere especial é qualquer um que não seja letra, número ou espaço (`src/lib/password-rules.ts`; a política real é do backend).
- [ ] 2.23 Telas de Bem-Estar da Fase 4, o que diverge do PDF ou não foi desenhado. Cores sem token: a etiqueta de categoria do card usa o `Chip` `tag` (`chip-tag`; no design é azul), o círculo do play usa `accent` (no design, um ciano mais claro) e o fundo do cartão do PDF usa `surface-teal` (no design, um verde bem claro). O destaque tem uma película `scrim` entre a foto e o texto, que o design não tem, e o contraste do texto claro fica perto de 3,4:1 com foto clara (valor informado, não medido no código). O card tem borda `border` no lugar da sombra, porque não há token de sombra. As imagens ficam em 16:9 (`aspect-video`), por falta de token de altura; módulo sem imagem, ou com imagem que não carrega, mostra um espaço reservado com ícone, que o design não mostra. O chip "Todos" não tem o ícone de grade. No PDF o separador é "•" ("PDF – 8 páginas • 2,4 MB"), onde o design traz " . ". O player não tem tela cheia nem tempo em texto, a barra de progresso é só de leitura, e o fundo `bubble`, a faixa `scrim` atrás dos controles e o indicador de carregamento são do app. O destaque mostra só a duração, sem "– meditação", e a duração e o play só aparecem quando o módulo tem vídeo. A tela de vídeo usa o `caption` da mídia como instrução, sem o subtítulo em negrito (1.6). Dois vídeos ou dois PDFs no mesmo módulo têm o mesmo rótulo visível ("Vídeo – 5 min", "Material de apoio – PDF"); só o nome lido pelo leitor de tela inclui o `caption`. As imagens além da capa aparecem dentro do bloco de mídias, com a legenda embaixo, sem tela própria. A seta de voltar da lista volta à tela anterior e, quando não há tela anterior, leva ao Início. Os textos de estado vazio e de aviso são do app: "Nenhum conteúdo de bem-estar disponível no momento.", "Nenhum conteúdo nesta categoria.", os de vídeo e de material não encontrados e os de vídeo e PDF sem conexão. O itálico do markdown é sintetizado pelo sistema, porque não há face itálica da Albert Sans carregada.
## 3. Divergências entre documentos

- [x] 3.1 Vídeo e PDF de bem-estar: o design mostra player e prévia dentro do app; `architecture-mobile.md` §7.3 mandava abrir no visualizador do sistema. Resolvido a favor do design, por decisão da usuária em 10 de outubro de 2026: o vídeo toca em player embutido (`expo-video`, dependência nova aprovada), e o PDF tem um cartão de prévia no app, com miniatura ilustrativa, e o botão "Abrir PDF", que abre a URL real com `expo-web-browser`, sem biblioteca de PDF. A §7.3 foi atualizada na mesma data.
- [x] 3.2 Testes: o `CLAUDE.md` exige 90% de cobertura por arquivo novo; `architecture-mobile.md` §12 dizia para testar só onde há lógica. A §12 agora registra que vale a §5 do `CLAUDE.md`.
- [ ] 3.3 Nomes das rotas de `architecture-mobile.md` §2. As pastas das abas (`lesson-plans/`, `schedule/`, `wellbeing/` e `profile/`) foram criadas na Fase 2 com os nomes do documento, e as três de recuperação de senha (`forgot-password`, `email-sent` e `new-password`), confirmadas pela usuária em 10 de outubro de 2026, na Fase 3. Na Fase 4, em 10 de outubro de 2026, foram criadas três rotas de bem-estar: o detalhe, que o documento previa como `wellbeing/[id].tsx`, ficou em `wellbeing/[id]/index.tsx`, e duas são novas, fora da proposta original: `wellbeing/[id]/video/[mediaId].tsx` e `wellbeing/[id]/pdf/[mediaId].tsx`. A §2 da arquitetura foi atualizada com as três. As demais (`lessons/`, `activities/`, `profile/settings`, `profile/about` e `enable-reminders`) seguem como proposta, a confirmar na implementação.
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
- [ ] 4.10 A máquina de desenvolvimento não tem `adb` nem emulador Android no PATH: `bun run android` (`expo start --android`) não funciona nela. Também não existem as pastas `android/` e `ios/` (sem prebuild). A conferência em aparelho depende de celular físico (ver 5.19).
- [ ] 4.11 Teste em celular físico contra o backend local do `iara-web`, feito pela primeira vez em 10 de outubro de 2026, pelo Expo Go. O que ele exige e as armadilhas encontradas:
  - `EXPO_PUBLIC_API_BASE_URL`, no `.env`, precisa do IP da LAN da máquina, que muda por DHCP (foi de `192.168.0.141` para `192.168.0.144` no mesmo dia). Depois de mudar o `.env`, reiniciar com `bun run start --clear`.
  - O backend precisa subir com `python manage.py runserver 0.0.0.0:8000`. `runserver` sem endereço escuta só em `127.0.0.1`, e o app mostra erro de conexão.
  - `apps/backend/config/settings/dev.py` do `iara-web` fixa `ALLOWED_HOSTS = ["localhost", "127.0.0.1"]` e ignora `DJANGO_ALLOWED_HOSTS`. O IP foi acrescentado à mão, numa alteração local não commitada do `iara-web`. Pendência: fazer o `dev.py` ler a variável de ambiente, para não editar código a cada troca de IP.
  - O `createsuperuser` do backend cria usuário `ADMIN`, que o app bloqueia no login. O professor de teste é criado com `User.objects.create_user(email, senha, name=...)`.
  - Sem a rota de `/media/` no `iara-web`, imagens, vídeos e PDFs do Bem-Estar não carregam no aparelho (ver 1.6). Ainda não testado em aparelho: é leitura do código do backend.
  - A conferir: build de release do Android (perfil `preview` do EAS) bloqueia `http://` por padrão; nesse caso, o teste contra backend local sem HTTPS só vale no Expo Go ou em development build.

## 5. Código e configuração do app

- [x] 5.1 Template do Expo removido de `src/`. Ficou o esqueleto: layouts raiz, `(auth)` e `(app)`, as rotas `login` e `index` com tela provisória, `components/ui/placeholder-screen.tsx` e `constants/theme.ts`. Era o estado ao fim da remoção; o atual está em 5.4.
- [x] 5.2 `tailwind.config.js` e `src/constants/theme.ts` têm os tokens do design, com os mesmos valores (conferido em `src/constants/theme.test.ts`).
- [x] 5.3 Pacotes de `architecture-mobile.md` §1 instalados, mais `@tanstack/react-query-persist-client` e `@hookform/resolvers`. Nenhum deles é usado em `src/` ainda.
- [ ] 5.4 Estado de `src/` em 10 de outubro de 2026, depois da Fase 4. `api/`: `types.gen.ts`, `client.ts`, `auth.ts`, `wellbeing.ts` e `query-keys.ts` (com as chaves `me`, `wellbeingCategories` e `wellbeingModule`, além das quatro iniciais). `auth/`: `token-storage.ts`, `refresh-queue.ts` e `auth-context.tsx`. `lib/`: `dates.ts` (com `localShortDate` e `localShortTime`), `query-client.ts`, `api-error-message.ts`, único ponto que traduz `ApiError` em mensagem de tela (agora com `OFFLINE_MESSAGE`), `form-api-errors.ts`, `password-rules.ts`, `wellbeing-media.ts` (capa e mídias de um módulo) e `markdown.ts` (5.27). `mocks/`: `password-recovery.ts` (5.21) e `wellbeing-media.ts` (5.26). `test-support/`: `fake-api.ts` (5.24), `wellbeing-fixtures.ts` e `video-player-mock.ts`. `hooks/`: `use-is-online.ts`, `use-ios-announcement.ts`, `use-query-screen-state.ts` e `use-go-back.ts`. `components/`: `tab-bar.tsx`, `curved-header.tsx`, `screen.tsx`, `auth-screen.tsx`, `component-showcase.tsx` (5.18), os da Fase 4 — `query-state-view.tsx`, `wellbeing-cover.tsx`, `wellbeing-card.tsx`, `featured-wellbeing-card.tsx`, `media-row.tsx`, `wellbeing-attachment-list.tsx`, `markdown-text.tsx`, `video-player.tsx` e `pdf-preview-card.tsx` — e os primitivos de `ui/`, todos listados em `.claude/skills/iara-app-ui/references/components.md`. `app/`: em `(auth)/`, `login.tsx`, `forgot-password.tsx`, `email-sent.tsx` e `new-password.tsx`; em `(app)/`, o layout de abas, `index.tsx` e as pastas `lesson-plans/`, `schedule/`, `wellbeing/` e `profile/`, cada uma com `_layout.tsx` de pilha e `index.tsx`; `wellbeing/` tem também `[id]/index.tsx`, `[id]/video/[mediaId].tsx` e `[id]/pdf/[mediaId].tsx`. Os testes de rota da fase ficam em `src/__tests__/app/` (`wellbeing-list`, `wellbeing-detail`, `wellbeing-video` e `wellbeing-pdf`). Fora de `src/`, `__mocks__/expo-secure-store.js`, `__mocks__/expo-video.js` e `__mocks__/expo-image.js`. Não existem `src/push/`, os hooks dos demais recursos (`lesson-plans.ts`, `schedule.ts`, `push-devices.ts`) nem as demais rotas de §2 da arquitetura.
- [x] 5.5 Script `gen:api` criado e `src/api/types.gen.ts` gerado. O arquivo fica fora do Biome (`biome.json`).
- [ ] 5.6 Itens de configuração do `app.json` e do EAS: ver o checklist de `architecture-mobile.md` §14. Feitos em 7 de outubro de 2026: `projectId` (projeto `@anabispo/iara-mobile` no EAS), `bundleIdentifier`, `package` e `eas.json`. Falta o plugin `expo-notifications` (fase 10). O perfil `development` do `eas.json` exige `expo-dev-client`, que ainda não é dependência do projeto.
- [x] 5.7 Barra de cinco abas criada em 8 de outubro de 2026: `src/app/(app)/_layout.tsx` usa `Tabs` do `expo-router` com o `TabBar` próprio (`src/components/tab-bar.tsx`) na prop `tabBar`, o que permite o círculo da aba ativa. O círculo é `accent` (`#17A4B2`), não `primary`, como medido nas telas do PDF. Cada pasta de aba tem um `_layout.tsx` de pilha, para as telas de segundo nível manterem a aba de origem ativa.
- [ ] 5.8 O PDF de design não está versionado, por decisão da usuária, e o nome do arquivo tem espaços (`IARA design app e gerenciador web.pdf`); no repositório web ele se chama `iara-design.pdf`.
- [x] 5.9 `README.md` do template substituído.
- [x] 5.10 Fonte **Albert Sans** instalada (`@expo-google-fonts/albert-sans`) e carregada no layout raiz, nos pesos 400, 500, 600 e 700. Falta conferir a renderização em aparelho ou emulador.
- [ ] 5.11 `bun run gen:api` ainda não foi executado contra o backend no ar. O `types.gen.ts` atual veio de um schema exportado offline no repositório web (`manage.py spectacular`, branch `docs/todo-frontend-status`); gerar de novo quando a API estiver acessível.
- [ ] 5.12 Ícone do app, ícone adaptativo do Android, splash e as cores de fundo deles no `app.json` ainda são os do template do Expo, e os demais arquivos do template continuam em `assets/` (`icon.png`, `splash-icon.png`, `expo.icon`, `react-logo*.png`, `expo-logo.png`, `tabIcons/` e outros). Resolvido em 10 de outubro de 2026 só o logotipo das telas de autenticação: a usuária adicionou `assets/images/iara-logo.png`, `iara-logo@2x.png` e `iara-logo@3x.png` (PNG com fundo transparente), e `src/components/auth-screen.tsx` mostra a imagem no lugar do texto provisório "IARA" (medida a confirmar em 2.22).
- [ ] 5.13 Dependências herdadas do template que nenhum arquivo de `src/` importa hoje: `@expo/ui`, `expo-constants`, `expo-device`, `expo-glass-effect`, `expo-linking`, `expo-symbols`, `expo-system-ui`, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets`. Saíram da lista por terem import em `src/`: `expo-font` (layout raiz), `expo-status-bar` (`CurvedHeader`) e, na Fase 4, em 10 de outubro de 2026, `expo-image` (`src/components/wellbeing-cover.tsx`) e `expo-web-browser` (`src/app/(app)/wellbeing/[id]/pdf/[mediaId].tsx`). Decidir quais ficam (a arquitetura prevê algumas; outras podem ser exigidas pelo Expo Router). Remover depende de autorização.
- [ ] 5.14 Geração de plano de aula mockada no app, por decisão da usuária em 6 de outubro de 2026: o envio de "Criar Plano com IARA", o acompanhamento do status e o detalhe do plano usam dado de exemplo em `src/mocks/` e não chamam a API. Falta integrar com `POST /lesson-plans/`, o polling de `architecture-mobile.md` §7.1 e `GET /lesson-plans/{id}/`; a integração depende dos itens de 1.3 (`duration_minutes` e `notes` obrigatórios, formato de `content`).
- [x] 5.15 Detecção de rede: `@react-native-community/netinfo` instalado com autorização da usuária em 6 de outubro de 2026 e ligado ao `onlineManager` em `src/lib/query-client.ts`. Sem rede a busca fica pausada e o cache continua legível; ao reconectar, ela roda de novo. Estado de rede desconhecido conta como online, e `isInternetReachable` é ignorado, porque a API pode estar em rede local sem internet.
- [ ] 5.16 Pendências da base da Fase 1, a resolver nas fases que as usam: `apiRequest` não aceita `AbortSignal`; `focusManager` não está ligado ao `AppState` (a pausa do polling em background depende disso); `query-keys.ts` só tem as quatro chaves de `architecture-mobile.md` §8; `clearPersistedCache()` com o provider montado deixa um cache vazio regravado na mesma chave; o envelope de erro é validado de forma estrita (`code` fora dos seis de `architecture-core.md` §7.9 ou `details` fora de `{ campo: string[] }` vira `UNEXPECTED_RESPONSE`).
- [ ] 5.17 A base da Fase 1 só rodou no Jest. Falta conferir em aparelho ou emulador (fuso do aparelho via `Intl` no Hermes) e contra o backend no ar (formato real do erro). A detecção de rede usa módulo nativo: só entra no app depois de um novo build nativo, e o comportamento ao desligar e religar a rede não foi conferido. Os tempos de cache em `src/lib/query-client.ts` (1 minuto de `staleTime`, 7 dias de cache persistido, 2 tentativas) foram confirmados pela usuária em 6 de outubro de 2026.
- [ ] 5.18 Vitrine provisória de componentes na aba Perfil (`src/components/component-showcase.tsx`, exibida por `src/app/(app)/profile/index.tsx`): existe só para a conferência visual da Fase 2 e sai quando a tela Meu Perfil for implementada (fase 9). Para abrir: `bun run start` com o Expo Go em celular físico, ou o APK de um novo build (ver 5.19), e tocar na aba Perfil, a última. Na Fase 3 a vitrine ganhou o botão provisório "Sair": o exemplo `destructive-outline` da seção Botões passou a ser o botão que encerra a sessão, porque a tela Configurações com "Sair" só vem na fase 9; ele sai junto com a vitrine.
- [ ] 5.19 A Fase 2 só rodou no Jest, mais um `expo export --platform android` que fechou o bundle: nada foi visto em aparelho ou emulador. Falta conferir a aparência (as classes NativeWind não viram estilo no Jest), a curva do cabeçalho, os seletores nativos de data e hora, o teclado com `KeyboardAvoidingView` no Android (se não ficar bom, a alternativa `react-native-keyboard-controller` é dependência nova e exige aprovação), a área segura, o leitor de tela e a fonte ampliada. `react-native-svg` e `@react-native-community/datetimepicker` são módulos nativos: só entram no APK com novo build do EAS, e o APK atual não os tem. O config plugin do datetimepicker ficou fora do `app.json` (só serve para tematizar o diálogo no Android). Caminhos para a conferência: (a) Expo Go em celular físico, com `bun run start` e leitura do QR code — executado pela usuária em 10 de outubro de 2026, e o projeto abre no Expo Go (4.11); (b) novo `eas build -p android --profile preview`, porque o APK existente é da Fase 1 — não executado. Pelo relato geral da usuária no Expo Go, em 10 de outubro de 2026, as telas estão parecidas com o design; o relato não foi item por item. Continuam pendentes a conferência detalhada (seletores nativos de data e hora, teclado no Android, leitor de tela e fonte ampliada) e o build nativo.
- [ ] 5.20 Pendências técnicas da Fase 2: `enable-reminders.tsx` direto em `(app)/` seria rota irmã das abas (barra visível, nenhuma aba selecionada), e a estrutura fica para decidir na fase 10; quando houver telas de segundo nível, definir `initialRouteName` nas pilhas das abas, para o voltar de um deep link cair na lista — feito em 10 de outubro de 2026 só na pilha de Bem-Estar (`unstable_settings` em `src/app/(app)/wellbeing/_layout.tsx`); as pilhas de `lesson-plans/`, `schedule/` e `profile/` seguem pendentes; o efeito de anúncio de erro de `src/components/ui/field-shell.tsx` duplica o hook `src/hooks/use-ios-announcement.ts` e deve ser unificado; o ícone de lixeira no Lucide 1.53 é `trash` (não existe `trash-2`).
- [ ] 5.21 Recuperação de senha mockada (Fase 3): fica inteira em `src/mocks/password-recovery.ts`, com três hooks `useMutation` e atraso simulado de 600 ms; não chama a rede, não envia e-mail e não muda senha. Para sair: endpoints do backend (1.1), mover os hooks para `src/api/` e trocar o import em `forgot-password.tsx`, `email-sent.tsx` e `new-password.tsx`; remover de `email-sent.tsx` o botão provisório "Simular abertura do link (provisório)".
- [ ] 5.22 Login e sessão contra o backend, conferidos em parte. Credencial inválida e refresh recusado são reconhecidos pelo `code` `UNAUTHENTICATED`; se o backend responder 401 fora do envelope de erro (formato padrão do SimpleJWT), o `client.ts` devolve `UNEXPECTED_RESPONSE`, o login mostra a mensagem genérica e o refresh recusado não desloga. Confirmado pela usuária em 10 de outubro de 2026, em celular físico com o Expo Go contra o backend local do `iara-web` (4.11): senha errada mostra a mensagem específica do app ("E-mail ou senha incorretos. Confira os dados e tente novamente."), ou seja, o backend responde a credencial inválida do login dentro do envelope, com `code` `UNAUTHENTICATED`; e o login de usuário `ADMIN` mostra o alerta de bloqueio e permanece no login. Não conferido: o refresh recusado e a sessão expirada, que dependem de o token vencer, e se `POST /auth/logout/` exige Bearer (pedido ao backend em 1.7).
- [ ] 5.23 Comportamento de sessão escolhido na Fase 3, a confirmar: restaurar a sessão é existir o par no SecureStore, sem chamada de rede na abertura (a validade só é conferida na primeira requisição) — a restauração ao reabrir foi vista funcionando em aparelho pela usuária em 10 de outubro de 2026 (5.25), e as demais escolhas deste item seguem a confirmar; falha de rede ou 5xx durante o refresh não desloga; se `GET /auth/me/` falhar logo após o login, o par é descartado e o erro vai ao formulário; o `Me` do login fica no cache em `queryKeys.me`, e ainda não há hook `useMe`; no logout com access vencido, o client renova antes, e o refresh novo fica válido no backend até expirar, embora apagado do aparelho; se a limpeza do SecureStore falhar no logout, a pessoa continua logada, sem mensagem; um 401 que chega depois de um refresh já concluído dispara um segundo refresh (válido, redundante); o desregistro de push no logout é da fase 10 (há `TODO` em `src/auth/auth-context.tsx`).
- [ ] 5.24 Estrutura da Fase 3, a confirmar: `src/test-support/` é pasta nova, fora de `architecture-mobile.md` §2 (o helper precisa ficar fora de `__tests__/`, onde o Jest trata todo arquivo como suíte) — decidir se o lugar fica; o layout raiz passou de `Slot` para `Stack` com `Stack.Protected`, e a troca entre login e app virou transição de pilha; `login.tsx` e `profile/index.tsx` disparam a ação sem devolver a promise ao `onPress`, porque o `fireEvent` da Testing Library 14 espera a promise do handler; o logotipo entra em `auth-screen.tsx` por `require` com caminho relativo, porque o alias `@/assets/*` do `tsconfig.json` não tem declaração de módulo `.png` para o `tsc` nem mapeamento no Jest, e nenhum arquivo de `src/` usa esse alias.
- [ ] 5.25 Conferência da Fase 3 em aparelho, feita em parte. A fase rodou no Jest, mais um `expo export --platform android` que fechou o bundle. Em 10 de outubro de 2026 a usuária conferiu em celular físico, pelo Expo Go (`bun run start --clear`), contra o backend local do `iara-web` pelo IP da LAN (4.11): o login de professor (`TEACHER`) entra e abre a tela inicial das abas; senha errada mostra a mensagem específica e o login de `ADMIN` mostra o alerta de bloqueio e permanece no login (5.22); o botão provisório "Sair" da aba Perfil (5.18) volta ao login; depois de um login correto, ao sair do app e reabrir, ele vai direto para a tela inicial, sem pedir login, o que confirma a restauração da sessão ao reabrir. Sobre a aparência, o relato dela foi geral, não item por item: as telas estão parecidas com o design, e a única correção é o logotipo, que precisa ser o arquivo correto (2.22 e 5.12). Falta conferir: permanecer deslogado ao reabrir o app depois de usar o botão "Sair", que o relato não cobriu; a aparência do logotipo novo, que entrou depois desse relato e só rodou no Jest; item por item, o teclado, a área segura, a barra de status escura, o leitor de tela, a fonte ampliada e o voltar do Android nas telas de recuperação; e tudo o que depende de build nativo, porque o teste foi no Expo Go, não em APK. O refresh recusado, a sessão expirada e o Bearer no logout seguem em 5.22.
- [ ] 5.26 Dados de mídia do Bem-Estar mockados (Fase 4): ficam em `src/mocks/wellbeing-media.ts`, que não chama a rede. `mockedVideoDurationLabel` devolve "5 min" e `mockedPdfDetails` devolve 8 páginas, "2,4 MB" e a página 1 da miniatura, iguais para toda mídia, com os valores do design. A miniatura do `PdfPreviewCard` é um ícone: o app não lê o arquivo. Para sair: campos de duração, páginas e tamanho em `WellbeingMedia` (1.6); as telas passam a ler da própria mídia e o arquivo é removido.
- [ ] 5.27 Markdown do `body` dos módulos, com código próprio e sem biblioteca, por decisão da usuária em 10 de outubro de 2026: `src/lib/markdown.ts` (leitor) e `src/components/markdown-text.tsx` (desenho). Cobre parágrafos, títulos (`#` com o estilo `title`; de `##` em diante, um estilo só), negrito, itálico e listas com marcador e numeradas. Não cobre links, imagens, código, tabelas, citações e linha horizontal, que saem como texto simples, com os símbolos à mostra. Lista aninhada também não é coberta: pelo código, o item recuado entra na mesma lista, sem o recuo. O itálico é sintetizado pelo sistema (2.23).
- [ ] 5.28 Pendências técnicas da Fase 4: o 404 do PDF não é detectado pelo app, porque o arquivo abre no navegador do sistema e o erro aparece lá dentro; um módulo que já está na lista em cache abre o detalhe sem requisição enquanto o dado da lista estiver no prazo de 1 minuto (`initialData` em `useWellbeingModule`); com `initialRouteName`, um link direto para detalhe, vídeo ou PDF monta a lista por baixo e dispara as buscas dela; puxar para atualizar sem rede não faz nada, sem aviso além do `OfflineNotice`; buscar todas as páginas de módulos e de categorias é uma requisição por página, em sequência, até o filtro existir no backend (1.6); `expo-video` é módulo nativo e só entra em APK com novo build do EAS, e não foi confirmado que o Expo Go do SDK 57 o traz.
- [ ] 5.29 A Fase 4 não foi verificada fora do Jest: nada foi visto em aparelho nem contra o backend. Falta conferir a aparência das quatro telas; a reprodução de vídeo, o som, a barra de progresso e a pausa ao trocar de aba; o `openBrowserAsync` com PDF; o cache de imagem sem rede; o leitor de tela e a fonte ampliada; e o contrato real — URLs absolutas em `file`, paginação das listagens e envelope de erro. As mídias dependem ainda de o backend de desenvolvimento servir `/media/` (1.6 e 4.11).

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
| 2 | Layout e componentes base | Concluída em 8 de outubro de 2026 |
| 3 | Sessão e login | Concluída em 10 de outubro de 2026 |
| 4 | Bem-Estar | Implementada em 10 de outubro de 2026; falta conferir em aparelho e contra o backend |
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

O próximo build só é obrigatório na fase 10 (push exige build em aparelho físico) e na fase 11 (APK final); a detecção de rede e os módulos nativos da Fase 2 (5.19) também só valem em build nativo.

**Depende de:** 3.4 e 5.6 (identificadores e projeto no EAS). Pendências que a fase deixou: 1.3 e 1.4 (schema), 1.7, 2.18, 5.16 e 5.17.

### Fase 2 — Layout e componentes base

A moldura do design e as peças que as telas repetem.

**Feito em 8 de outubro de 2026**, na branch `feat/phase-2-layout`. `bunx biome check .`, `bunx tsc --noEmit` e `bun run test:coverage` passam, com 35 suítes, 446 testes e 100% de cobertura em todos os arquivos de `src/`. Só rodou no Jest (5.19). Dependências novas, aprovadas pela usuária: `lucide-react-native`, `react-native-svg` e `@react-native-community/datetimepicker`. O [PR #4](https://github.com/analiciasouza/iara-mobile/pull/4) (`feat(ui): add phase 2 layout, navigation and UI primitives`) foi aberto em 8 de outubro de 2026 contra a `develop`, com 10 commits, e já foi mesclado (commit de merge `35d32d5`).

- [x] `TabBar`: cinco abas em `src/app/(app)/_layout.tsx`, só com ícones, com o círculo `accent` na aba ativa (5.7).
- [x] Rotas das cinco abas criadas. Início, Planos de Aula, Agenda e Bem-Estar mostram a tela provisória; Perfil mostra a vitrine provisória de componentes (5.18).
- [x] `CurvedHeader` e `Screen`: cabeçalho curvo em SVG e moldura com área segura, rolagem e teclado (`references/layout.md`).
- [x] Primitivos de `references/components.md` em `src/components/ui/`: `Button`, `TextField`, `PasswordField`, `SelectField`, `DateField`, `TimeField` (os dois com seletor nativo), `Chip`, `IconButton`, `ConfirmModal`, `EmptyState` e `SectionTitle`.
- [x] Estados de tela: `LoadingState` com `Skeleton`, `ErrorState` e `OfflineNotice`, mais `useIsOnline` e `apiErrorMessage`.

**Depende de:** 2.3, 2.4, 2.5, 2.12 e 2.17, respondidas em 8 de outubro de 2026. Pendências que a fase deixou: 2.2, 2.3, 2.17, 2.19 a 2.21 e 5.18 a 5.20.

### Fase 3 — Sessão e login

**Feito em 10 de outubro de 2026**, na branch `feat/phase-3-auth`. `bunx biome check .`, `bunx tsc --noEmit` e `bun run test:coverage` passam, com 48 suítes, 648 testes e 100% de cobertura em todos os arquivos de `src/`. Rodou no Jest, mais um `expo export --platform android` que fechou o bundle. No mesmo dia a usuária conferiu o login em celular físico, pelo Expo Go, contra o backend local do `iara-web` pelo IP da LAN (4.11); o que essa conferência cobriu e o que ficou de fora está em 5.22 e 5.25. Nenhuma dependência nova. O [PR #5](https://github.com/analiciasouza/iara-mobile/pull/5) (`feat(auth): add session, login and mocked password recovery`) foi aberto em 10 de outubro de 2026 contra a `develop`, com 10 commits, e já foi mesclado (commit de merge `83305b8`).

- [x] `src/auth/token-storage.ts`, com os tokens em `expo-secure-store`.
- [x] `src/auth/refresh-queue.ts` ligado ao `client.ts`: fila única de refresh no 401.
- [x] `src/auth/auth-context.tsx` e auth gate no layout raiz.
- [x] Tela de login com `react-hook-form` e `zod`, com o erro da API levado ao campo.
- [x] Logout com limpeza completa da sessão e do cache.
- [x] Telas `forgot-password`, `email-sent` e `new-password`.
- [x] Login conferido contra o backend local pelo IP da LAN, em 10 de outubro de 2026, pela usuária, em celular físico com o Expo Go (5.22 e 5.25).

**Depende de:** 3.3 (rotas de recuperação de senha com os nomes de `architecture-mobile.md` §2) e o comportamento para usuário `ADMIN`, decididos pela usuária em 10 de outubro de 2026: o `ADMIN` é bloqueado no login, com os tokens descartados, `POST /auth/logout/` em melhor esforço e o alerta "Este aplicativo é para professores. Administradores devem acessar o gerenciador web." Pendências que a fase deixou: 1.1, 1.7, 2.22, 4.11 e 5.21 a 5.25.
**Mockado:** recuperação de senha inteira (1.1 e 5.21). A tela E-mail enviado tem o botão provisório "Simular abertura do link (provisório)", fora do design, que leva a Nova senha; "Criar nova senha" com senha válida volta ao login com aviso de sucesso, sem mudar senha.

### Fase 4 — Bem-Estar

Primeiro recurso real, só de leitura: valida a camada de API de ponta a ponta.

**Feito em 10 de outubro de 2026**, na branch `feat/phase-4-wellbeing`. `bunx biome check .` (168 arquivos), `bunx tsc --noEmit` e `bun run test:coverage` passam, com 69 suítes, 892 testes e 100% de cobertura em todos os arquivos de `src/`. Só rodou no Jest, mais um `expo export --platform android` que fechou o bundle: nada foi conferido em aparelho nem contra o backend (5.29). Dependência nova, aprovada pela usuária: `expo-video` (`~57.0.5`, com o plugin `expo-video` no `app.json`).

- [x] `src/api/wellbeing.ts`: hooks `useWellbeingCategories`, `useWellbeingModules` e `useWellbeingModule`, sobre `GET /wellbeing/categories/`, `GET /wellbeing/modules/` e `GET /wellbeing/modules/{id}/`. As duas listagens buscam todas as páginas; o detalhe parte do módulo que já está na lista em cache. Chaves novas em `src/api/query-keys.ts`: `wellbeingCategories` e `wellbeingModule`.
- [x] Lista (`wellbeing/index.tsx`): chips de categoria, com "Todos" e filtro feito no app, conteúdo em destaque (`FeaturedWellbeingCard`), cards de "Tópicos de saúde mental" (`WellbeingCard`), puxar para atualizar e estado vazio.
- [x] Detalhe (`wellbeing/[id]/index.tsx`): capa (`WellbeingCover`), título, etiqueta da categoria, `body` em markdown e bloco de mídias (`WellbeingAttachmentList`, com `MediaRow`).
- [x] Tela de vídeo (`wellbeing/[id]/video/[mediaId].tsx`): player dentro do app (`VideoPlayer`, sobre `expo-video`), com play e pausa, barra de progresso e som; sem rede, um aviso ocupa o lugar do player.
- [x] Tela de PDF (`wellbeing/[id]/pdf/[mediaId].tsx`): cartão `PdfPreviewCard` com nome, páginas, tamanho e miniatura ilustrativa, e o botão "Abrir PDF", que abre a URL da API com `openBrowserAsync` do `expo-web-browser`.
- [x] Renderizador de markdown próprio: `src/lib/markdown.ts` e `src/components/markdown-text.tsx` (5.27).
- [x] Estado de tela das buscas: `src/hooks/use-query-screen-state.ts` e `src/components/query-state-view.tsx` (carregando, erro ou sem conexão sem cache, e conteúdo com aviso de sem conexão); `src/hooks/use-go-back.ts` para a seta de voltar; `OFFLINE_MESSAGE` em `src/lib/api-error-message.ts`; prop `accessibilityLabel` no `TextLink`.
- [x] Apoio de teste: `__mocks__/expo-video.js` e `__mocks__/expo-image.js`, e, em `src/test-support/`, `wellbeing-fixtures.ts` e `video-player-mock.ts`.

**Depende de:** 3.1, decidida pela usuária em 10 de outubro de 2026 a favor do design: vídeo em player dentro do app e PDF com prévia no app e abertura pelo `expo-web-browser`. Decididos na mesma data, enquanto a 1.6 não é atendida: filtro por categoria feito no app, sobre todas as páginas de módulos; destaque igual ao primeiro módulo que a API devolve, sem repetir nos cards; capa igual à primeira mídia `IMAGE`, com espaço reservado quando não há imagem; `body` tratado como markdown. Segue dependendo de 1.6 a mídia servida em desenvolvimento, sem a qual as mídias não podem ser conferidas em aparelho. Pendências que a fase deixou: 1.6, 2.16, 2.23, 3.3, 4.11, 5.13, 5.20 e 5.26 a 5.29.
**Mockado:** duração do vídeo ("5 min"), número de páginas (8) e tamanho ("2,4 MB") do PDF, e a miniatura do PDF, que é ilustrativa e indica sempre a página 1 (1.6 e 5.26).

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
- [ ] Meu Perfil: nome, e-mail e "Histórico", no lugar da vitrine provisória (5.18).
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

**Depende de:** 2.11; 5.20 (lugar da rota `enable-reminders`); projeto no EAS (fase 1).

### Fase 11 — Fechamento e entrega

- [ ] `bun run gen:api` contra o backend no ar e ajuste do que mudar (5.11).
- [ ] Geração de plano de aula integrada à API no lugar do mock (5.14).
- [ ] Mocks trocados pela API nos itens da seção 1 já resolvidos; o que sobrar fica listado aqui.
- [ ] Ícone, splash e imagens do app no lugar dos do template (5.12); `userInterfaceStyle` decidido (2.15).
- [ ] Dependências sem uso resolvidas (5.13).
- [ ] Cada tela comparada com a página do PDF, com as correções de texto da 2.16.
- [ ] Revisão de acessibilidade: rótulos, área de toque de 44pt e contraste (2.17).
- [ ] APK final com `eas build -p android --profile preview`.
