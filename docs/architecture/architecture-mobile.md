# Arquitetura — `iara-mobile`

**Repositório:** aplicativo do professor. React Native com Expo.

| | |
|---|---|
| **Versão** | 2.1 |
| **Data** | 5 de outubro de 2026 |
| **Status** | Proposta para validação |

---

## 0. Escopo

Este documento descreve **o interior do app**: navegação, telas, camadas, bibliotecas, consumo da API, sessão, polling, cache offline, push e distribuição.

**O backend está em repositório próprio** e não é descrito aqui. O app o enxerga como uma URL e um schema OpenAPI — nada mais.

**O app não tem regra de negócio.** Ele exibe, coleta entrada e chama a API. Toda decisão de domínio vive no backend — é isso que permite corrigir regra sem republicar o app, o que importa porque **a versão instalada no celular do professor não é controlável**.

### 0.1 Convenção de idioma

| O quê | Idioma |
|---|---|
| Pastas, arquivos, componentes, hooks, tipos, funções | **Inglês** |
| Rótulos de diagrama | **Inglês** |
| Documentação e comentários | **Português** |
| **Todo texto exibido na tela** | **Português** |

### 0.2 Convenção de nomes de arquivo

O projeto já usa **kebab-case** (`placeholder-screen.tsx`, `types.gen.ts`). Manter. Componentes exportados continuam em `PascalCase`; o arquivo é kebab.

> **Nomes:** o repositório, o `name` do `package.json` e o `name` e `slug` do `app.json` usam `iara-mobile`; o `scheme` é `iara`. O `slug` ficou preso ao projeto `@anabispo/iara-mobile` no EAS, e o `scheme` muda só com novo build nativo.

---

## 1. Stack real

O projeto já está scaffoldado. Esta é a stack em uso:

| Item | Escolha |
|---|---|
| Runtime | **Expo SDK 58** · React Native 0.88 · React 19.3 |
| Navegação | **Expo Router** — file-based em `src/app/`, com `typedRoutes` ligado |
| Estilo | **NativeWind 4** + Tailwind 3 |
| Componentes | `@expo/ui`, `expo-symbols`, `expo-image`, `expo-glass-effect` |
| Vídeo | `expo-video` (`~58.0.12`, com o plugin `expo-video` no `app.json`) — player do Bem-Estar (§7.3), aprovado em 10 de outubro de 2026 |
| Lint e formato | **Biome** — tabs, aspas duplas |
| Gerenciador | **bun** |
| Compilador | React Compiler ligado (`experiments.reactCompiler`) |

**Já instalados, ainda sem uso em `src/`** (as camadas que os usam são planejadas):

| Pacote | Para quê |
|---|---|
| `@tanstack/react-query` | Estado de servidor. Mesmo modelo do painel web |
| `@tanstack/query-async-storage-persister` + `@tanstack/react-query-persist-client` + `@react-native-async-storage/async-storage` | Cronograma legível offline |
| `expo-secure-store` | Tokens. **Nunca `AsyncStorage` para token** |
| `expo-notifications` | Push |
| `react-hook-form` + `@hookform/resolvers` + `zod` | Formulários |
| `date-fns` + `date-fns-tz` | Conversão UTC → local |
| `openapi-typescript` | Gerar tipos do schema do backend |

**Sem Redux, sem Zustand, sem Context para dados de servidor.** O único Context é o de autenticação, porque sessão é de fato estado global de cliente.

> **`typedRoutes` já está ligado.** Isso dá autocomplete e checagem nas rotas — vale manter e não contornar com `as any` em `router.push`.

---

## 2. Estrutura

```
iara-mobile/
├── src/
│   ├── app/                          # rotas — Expo Router
│   │   ├── _layout.tsx               # providers + auth gate
│   │   ├── (auth)/
│   │   │   ├── login.tsx
│   │   │   ├── forgot-password.tsx   # pede o link de nova senha
│   │   │   ├── email-sent.tsx        # reenvia o link
│   │   │   └── new-password.tsx      # aberta pelo link do e-mail (uid + token)
│   │   └── (app)/
│   │       ├── _layout.tsx           # tabs — cinco abas
│   │       ├── (home)/               # pilha da aba Início
│   │       │   ├── _layout.tsx
│   │       │   ├── index.tsx         # Início (home)
│   │       │   └── enable-reminders.tsx  # permissão de notificações
│   │       ├── lesson-plans/
│   │       │   ├── index.tsx
│   │       │   ├── new.tsx           # conversa com a IARA
│   │       │   ├── [id].tsx          # detalhe + polling
│   │       │   ├── lessons/
│   │       │   │   ├── index.tsx     # Minhas Aulas
│   │       │   │   ├── new.tsx
│   │       │   │   └── [id]/
│   │       │   │       ├── index.tsx # dados da aula
│   │       │   │       └── edit.tsx
│   │       │   └── activities/
│   │       │       ├── index.tsx     # Minhas Atividades
│   │       │       ├── new.tsx
│   │       │       └── [id]/
│   │       │           ├── index.tsx # detalhe da atividade
│   │       │           └── edit.tsx
│   │       ├── schedule/
│   │       │   └── index.tsx         # Agenda — semana
│   │       ├── wellbeing/
│   │       │   ├── index.tsx         # lista: categorias, destaque e cards
│   │       │   └── [id]/
│   │       │       ├── index.tsx     # detalhe do conteúdo
│   │       │       ├── video/
│   │       │       │   └── [mediaId].tsx   # player dentro do app
│   │       │       └── pdf/
│   │       │           └── [mediaId].tsx   # prévia e "Abrir PDF"
│   │       └── profile/
│   │           ├── index.tsx         # Meu Perfil e Histórico
│   │           ├── settings.tsx      # Configurações, versão e "Sair"
│   │           ├── change-password.tsx # Alterar Senha
│   │           ├── edit-details.tsx  # Alterar Meus Dados (só o nome)
│   │           └── about.tsx         # Sobre o Aplicativo
│   │
│   ├── api/
│   │   ├── client.ts                 # fetch + auth + refresh + erro
│   │   ├── types.gen.ts              # GERADO do OpenAPI — não editar
│   │   ├── query-keys.ts
│   │   ├── pagination.ts             # busca todas as páginas de uma listagem
│   │   ├── cached-item.ts            # item mais novo entre as listas em cache (aulas, atividades, bem-estar)
│   │   ├── auth.ts                   # login, refresh, usuário atual e logout
│   │   ├── lesson-plans.ts
│   │   ├── schedule.ts
│   │   ├── wellbeing.ts
│   │   ├── reports.ts                # resumo de "Atividade do dia"
│   │   ├── notifications.ts          # lista do sino
│   │   ├── password.ts               # recuperação e troca de senha
│   │   └── push-devices.ts
│   ├── auth/
│   │   ├── auth-context.tsx
│   │   ├── token-storage.ts          # SecureStore
│   │   └── refresh-queue.ts
│   ├── push/
│   │   ├── register-device.ts
│   │   └── notification-handlers.ts
│   ├── components/
│   │   ├── ui/
│   │   ├── lesson-card.tsx
│   │   ├── activity-item.tsx
│   │   └── plan-status-badge.tsx
│   ├── hooks/
│   │   ├── use-query-screen-state.ts # estado da tela a partir das buscas
│   │   ├── use-go-back.ts            # seta de voltar, com destino quando não há tela anterior
│   │   ├── use-lesson-plan-polling.ts # polling do status do plano (§7.1)
│   │   ├── use-can-write.ts          # se as ações de escrita ficam habilitadas (§8)
│   │   ├── use-lesson-plan-deletion.ts # exclusão de plano a partir de uma lista
│   │   ├── use-video-duration.ts     # duração lida do arquivo por um player sem tela
│   │   └── use-debounced-value.ts    # valor só depois de uma pausa (busca digitada)
│   ├── constants/
│   │   ├── about-credits.ts          # créditos de "Sobre o Aplicativo"
│   │   └── theme.ts
│   ├── lib/
│   │   ├── dates.ts                  # UTC → local, em um lugar só
│   │   ├── query-client.ts
│   │   ├── wellbeing-media.ts        # capa e mídias de um módulo
│   │   ├── markdown.ts               # leitor de markdown básico do `body`
│   │   ├── file-size.ts              # tamanho de arquivo em pt-BR, base 1000 ("2,4 MB")
│   │   ├── video-duration.ts         # duração utilizável e texto ("5 min", "45 s")
│   │   ├── app-version.ts            # versão do app, da configuração do Expo
│   │   ├── person-name.ts            # primeiro nome e iniciais
│   │   ├── lesson-plan-progress.ts   # percentual do chip de status, fixo por status
│   │   ├── lessons.ts                # turma e sala, tema do card e total de aulas programadas
│   │   └── settings-notice.ts        # aviso de sucesso de Configurações (parâmetro `notice`)
│   ├── mocks/                        # dado e ação de exemplo do que a API ainda não atende
│   │   ├── lesson-plans.ts           # turmas da conversa e chips de disciplina com contagem
│   │   └── profile.ts                # Histórico: ordem, busca e tipo dos planos
│   ├── test-support/                 # apoio de teste, fora do bundle — lugar a confirmar (TODO.md 5.24)
│   └── global.css
│
├── assets/
├── app.json
├── biome.json
├── tailwind.config.js
├── .env.example
└── package.json
```

> **As rotas seguem o design do app** (`docs/design/`, páginas 1 a 11). Os nomes de arquivo das telas que não existiam na versão 2.0 deste documento (`lessons/`, `activities/`, `profile/settings`, `profile/about` e `enable-reminders`) eram proposta; `lessons/`, `activities/`, `profile/settings` e `profile/about` foram criados com esses nomes nas fases 6, 7 e 9 (13, 15 e 16 de outubro de 2026), e `enable-reminders` foi criada na Fase 10, em 22 de outubro de 2026, dentro do grupo `(home)/`, junto com o Início, que saiu de `(app)/index.tsx` (`TODO.md` 5.20); a URL `/enable-reminders` não mudou. As três de recuperação de senha (`forgot-password`, `email-sent` e `new-password`) foram confirmadas e criadas em 10 de outubro de 2026, com dado de exemplo, e passaram a chamar a API na Fase 11, em 24 de outubro de 2026 (commit `5988fca`), quando também foram criadas `profile/change-password` e `profile/edit-details`, que o design não desenhou. Na mesma data foram criadas as rotas de bem-estar: o detalhe passou de `wellbeing/[id].tsx` para `wellbeing/[id]/index.tsx`, e `video/[mediaId].tsx` e `pdf/[mediaId].tsx` são novas, por causa da decisão da §7.3. A árvore mostra só parte dos arquivos de `hooks/`, `lib/` e `mocks/`; o estado completo de `src/` está no `TODO.md` 5.4. O que o design mostra e a API ainda não atende fica com dado de exemplo em `mocks/` até o backend entregar (ver `TODO.md` §1); desde 24 de outubro de 2026 nenhuma tela inteira é mockada.

**`src/app/` só tem tela.** Nada de `fetch`, nada de lógica de sessão, nada de formatação de data solta. Tudo isso vive nas outras pastas de `src/`. É o que mantém a tela substituível e a lógica testável.

---

## 3. Navegação

```mermaid
flowchart TB
    start(["app opens"]) --> chk{"valid refresh<br/>token?"}
    chk -->|"no"| login["(auth)/login"]
    chk -->|"yes"| tabs

    login -->|"authenticated"| tabs

    subgraph tabs["(app) — tab navigator, five tabs"]
        hom["Home<br/><i>initial</i>"]
        pln["Lesson plans"]
        sch["Schedule"]
        wbg["Wellbeing"]
        prf["Profile"]
    end

    hom -.-> rem["enable-reminders<br/>notification permission"]
    hom --> plnN
    pln --> plnN["lesson-plans/new<br/>chat with IARA"]
    pln --> plnD["lesson-plans/[id]<br/>detail + polling"]
    plnN -->|"202 Accepted"| plnD
    pln --> les["lesson-plans/lessons<br/>lessons CRUD"]
    pln --> act["lesson-plans/activities<br/>activities CRUD"]
    sch --> lesD["lesson-plans/lessons/[id]<br/>lesson detail"]
    wbg --> wbgD["wellbeing/[id]<br/>content + media"]
    wbgD --> wbgV["wellbeing/[id]/video/[mediaId]<br/>in-app player"]
    wbgD --> wbgP["wellbeing/[id]/pdf/[mediaId]<br/>preview + open PDF"]
    prf --> set["profile/settings"]
    set --> abt["profile/about"]
    set --> pwd["profile/change-password"]
    set --> det["profile/edit-details"]

    classDef t fill:#eef2ff,stroke:#4f46e5,color:#312e81
    class hom,pln,sch,wbg,prf t
```

**São cinco abas, na ordem do design:** Início, Planos de Aula, Agenda, Bem-Estar e Perfil.

**`Início` é a tela inicial.** Ela resume o dia e dá atalho para criar plano, para os planos recentes e para o bem-estar. A agenda da semana passou a ser uma aba própria (`schedule`). Aulas e atividades são gerenciadas a partir da aba Planos de Aula, como no design, e por isso suas rotas ficam sob `lesson-plans/`.

> **Alterado na versão 2.1.** A versão 2.0 previa quatro abas, com `schedule` como tela inicial e o detalhe da aula em `schedule/[id]`. O design do app (outubro de 2026) definiu cinco abas com `Início` como home, e este documento passou a segui-lo.

**O auth gate vive no `src/app/_layout.tsx` raiz**, não em cada tela. Uma decisão, um lugar — tela protegida esquecida é falha silenciosa.

---

## 4. Camadas

```mermaid
flowchart TB
    scr["src/app/**<br/><i>screens</i>"] --> hk["src/api/*.ts<br/><i>TanStack Query hooks</i>"]
    hk --> cl["src/api/client.ts<br/><i>fetch + auth + errors</i>"]
    cl --> tp["src/api/types.gen.ts<br/><i>generated from OpenAPI</i>"]
    cl --> be(["backend /api/v1/"])
    cl --> rf["src/auth/refresh-queue.ts"]
    rf --> st["src/auth/token-storage.ts<br/><i>SecureStore</i>"]
    scr --> cp["src/components/<br/><i>NativeWind</i>"]
    scr --> dt["src/lib/dates.ts"]

    classDef g fill:#fff4e6,stroke:#d97706,color:#7c2d12
    class tp g
```

**Nenhuma tela chama `fetch` direto.** Toda chamada passa por um hook em `src/api/`. Isso mantém erro, refresh de token e cache em um lugar só — e permite testar a lógica sem montar tela.

---

## 5. Camada de API

### 5.1 Tipos gerados, nunca escritos

O schema OpenAPI é o único elo com o backend. Não há monorepo compartilhado, não há import cruzado, não há compilador vendo os dois lados.

```json
{
  "scripts": {
    "gen:api": "openapi-typescript http://localhost:8000/api/v1/schema/ -o src/api/types.gen.ts"
  }
}
```

`types.gen.ts` é **commitado** e **nunca editado à mão**. Quando o backend mudar um campo, `bun run gen:api` faz o TypeScript apontar cada lugar quebrado — em tempo de compilação, não no celular do avaliador.

> Tipo escrito à mão no mobile é a falha mais provável deste projeto: a divergência com o backend não gera erro em lugar nenhum até a tela abrir vazia.

### 5.2 URL da API

```bash
# .env.example
EXPO_PUBLIC_API_BASE_URL=http://192.168.0.10:8000/api/v1
```

**`localhost` não funciona em celular físico** — o `localhost` do aparelho é o próprio aparelho.

| Onde roda | URL |
|---|---|
| Celular físico na mesma Wi-Fi | `http://<IP-da-máquina>:8000` |
| Emulador Android | `http://10.0.2.2:8000` |
| Simulador iOS | `http://localhost:8000` |

E o backend precisa de `runserver 0.0.0.0:8000` com o IP da LAN em `ALLOWED_HOSTS`, senão devolve 400 e a mensagem no app não diz o motivo.

> Variáveis `EXPO_PUBLIC_*` vão para o bundle e **são públicas**. Nunca colocar segredo — em especial, nunca a chave do LLM. O app fala só com a nossa API.

### 5.3 Tratamento de erro

O backend devolve formato único, com `code` em inglês e `message` em português. O client traduz para uma exceção tipada, e a tela decide o que exibir:

| `code` | O que o app faz |
|---|---|
| `VALIDATION` | Marca os campos do formulário com `details` |
| `UNAUTHENTICATED` | Dispara o fluxo de refresh (§6) |
| `FORBIDDEN` | Mensagem e volta |
| `RATE_LIMITED` | "Você atingiu o limite de gerações de hoje" — mensagem específica, não erro genérico |
| rede indisponível | Estado offline; cronograma em cache continua legível |

---

## 6. Autenticação e sessão

```mermaid
sequenceDiagram
    autonumber
    participant U as Teacher
    participant A as App
    participant S as SecureStore
    participant API as Backend

    U->>A: email + password
    A->>API: POST /auth/token/
    API-->>A: access (30min) + refresh (14d)
    A->>S: store pair
    A->>API: POST /notifications/devices/
    Note over A,API: register push token<br/>right after login

    Note over A,API: normal usage
    A->>API: GET /schedule/lessons/ + Bearer
    API-->>A: 200

    Note over A,API: access expired
    A->>API: request with expired access
    API-->>A: 401
    A->>A: hold new calls, enqueue them
    A->>API: POST /auth/token/refresh/
    alt refresh valid
        API-->>A: new pair
        A->>S: update
        A->>API: replay queued calls
    else refresh expired or revoked
        API-->>A: 401
        A->>S: clear
        A->>U: back to login
    end
```

**`expo-secure-store`, nunca `AsyncStorage` para token.** `AsyncStorage` é texto puro no sistema de arquivos do app — legível em aparelho com root ou por backup. `SecureStore` usa Keychain e Keystore. A diferença é uma linha de código.

> `AsyncStorage` continua sendo usado — mas para o **cache de queries** (§8), que é dado já público para aquele usuário. Token e cache vão para lugares diferentes.

**Fila de refresh é obrigatória.** A tela de cronograma dispara várias requisições ao abrir. Se todas tomarem 401 juntas, sem fila são vários refreshes concorrentes — e com `ROTATE_REFRESH_TOKENS` ativo no backend, o primeiro invalida os demais e o professor é deslogado sem motivo aparente. É intermitente, aparece só quando o token expira, e some no debug.

**Cenário específico de mobile: app em background por dias.** O access expira sempre; o refresh (14 dias) é o que sustenta a sessão. Ao voltar do background, o app tenta a requisição, toma 401, renova e segue — o usuário não vê nada. **Só depois de 14 dias sem abrir** é que cai no login.

---

## 7. Fluxos

### 7.1 Geração de plano de aula

A geração é assíncrona no backend: o `POST` devolve `202` imediatamente, com o `LessonPlan` inteiro em `PENDING` (e `content` nulo), e o app acompanha o status por polling. O app envia só `title`, `subject`, `grade` e `topic` e grava o plano devolvido no cache do detalhe (`queryKeys.lessonPlan(id)`), para a tela abrir sem estado de carregando (`useCreateLessonPlan` em `src/api/lesson-plans.ts`, desde 24 de outubro de 2026, commit `0fbffcf`).

```mermaid
sequenceDiagram
    autonumber
    participant U as Teacher
    participant A as App
    participant API as Backend

    U->>A: fills title, subject, grade, topic
    A->>API: POST /lesson-plans/
    API-->>A: 202 LessonPlan (status PENDING, content null)
    A->>U: navigate to lesson-plans/[id]

    loop every 3s while PENDING or PROCESSING
        A->>API: GET /lesson-plans/{id}/
        API-->>A: { status }
    end

    alt COMPLETED
        API-->>A: { status, content }
        A->>U: render the plan
    else FAILED
        API-->>A: { status, error_message }
        A->>U: show message + retry button
    else client timeout
        A->>U: "Está demorando mais que o normal"<br/>keep screen refreshable
    end
```

**Implementação — polling declarativo:**

```ts
export function useLessonPlan(id: string) {
	return useQuery({
		queryKey: queryKeys.lessonPlan(id),
		queryFn: () => api.lessonPlans.detail(id),
		refetchInterval: (query) => {
			const status = query.state.data?.status
			return status === "PENDING" || status === "PROCESSING" ? 3000 : false
		},
	})
}
```

**Quatro cuidados que a tela precisa ter:**

1. **Parar o polling ao sair da tela.** O TanStack Query já faz isso ao desmontar — mas só se o `refetchInterval` estiver na tela de detalhe, não num provider global.
2. **Parar em background.** Polling com o app minimizado gasta bateria e dados sem ninguém olhando. `AppState` pausa e retoma.
3. **Desistir depois de ~3 minutos.** Trocar a mensagem, parar o intervalo, oferecer recarga manual. Polling infinito é bateria queimando em silêncio.
4. **Navegar imediatamente após o `202`.** A tela de detalhe é o lugar da espera. Segurar o usuário no formulário com spinner desperdiça a única vantagem real do fluxo assíncrono.

**`FAILED` precisa de saída.** `error_message` sempre vem preenchida e existe `POST /lesson-plans/{id}/retry/`. Tela de erro sem botão de ação é onde a demonstração trava na frente da banca.

### 7.2 Cronograma

```ts
useQuery({
	queryKey: queryKeys.lessonsInWindow(window),
	queryFn: () => fetchLessons(window),
})
```

- **A janela é obrigatória** na API. O app pede uma semana por vez, nunca o histórico inteiro.
- A chave de cache inclui a janela — semanas diferentes são entradas diferentes, e navegar para trás não refaz requisição.
- **É a tela que precisa funcionar offline.** É o uso diário, e rede de escola é irregular.

> **Estado em 13 de outubro de 2026.** O schema de `GET /schedule/lessons/` ainda não tem `starts_after` e `starts_before`. Até ter, o app busca todas as páginas de aulas (`fetchLessons` em `src/api/schedule.ts`, chave `lessonsList`) e recorta o dia no app (`src/mocks/lessons.ts`). A regra da janela continua valendo e volta a ser aplicada quando o schema trouxer os parâmetros (`TODO.md` 1.4 e 5.33).
>
> **Estado em 24 de outubro de 2026 (commit `86b3dde`).** A janela é enviada à API: `useLessonsInWindow(window)` em `src/api/schedule.ts` busca todas as páginas de `GET /schedule/lessons/?starts_after=&starts_before=` (`fetchLessons(window)`), com a chave `lessonsInWindow(window)`, e confia na ordem de início do backend. Minhas Aulas pede o dia selecionado, a Agenda a semana exibida, o Início o dia de hoje, e "Vincular a uma aula" de 30 dias antes a 60 dias depois da data da atividade. `fetchLessons` sem janela, a chave `lessonsList` e o recorte em `src/mocks/lessons.ts` saíram (`TODO.md` 1.4 e 5.49).

**Toda data que chega é UTC.** A conversão para o fuso local acontece **em `src/lib/dates.ts`, e só ali**:

```ts
export function toLocal(iso: string): Date { ... }
export function shortTime(iso: string): string { ... }
```

Formatação de data espalhada pelas telas é como bug de fuso entra: uma tela converte, outra não, e a aula das 14h aparece às 17h em um lugar só.

### 7.3 Bem-estar

Lista e detalhe de módulos publicados. **A mídia é baixada direto do storage** — o backend nunca faz proxy de arquivo.

- Imagem: `expo-image`, já no projeto, com cache e placeholder.
- Vídeo: player embutido, com `expo-video`, em tela própria (`wellbeing/[id]/video/[mediaId].tsx`). Os controles são os do design, desenhados pelo app, e não os do sistema.
- PDF: prévia no app, em tela própria (`wellbeing/[id]/pdf/[mediaId].tsx`), com um cartão de nome, páginas e tamanho e uma miniatura ilustrativa; o botão "Abrir PDF" abre a URL real com `expo-web-browser`. O app não lê o arquivo e não tem biblioteca de PDF.
- A URL vem pronta da API. **O app nunca monta caminho de arquivo.**

> **Decisão de 10 de outubro de 2026.** **Contexto:** o design mostra player e prévia de PDF dentro do app, e este documento mandava abrir os dois no visualizador do sistema, com a nota de que player embutido era escopo que não se justificava no MVP (`TODO.md` 3.1). **Opções:** (a) manter o visualizador do sistema, via `expo-linking` ou `expo-web-browser`; (b) seguir o design. **Decisão da usuária:** (b), com `expo-video` como dependência nova para o vídeo e sem dependência nova para o PDF. **Consequências:** `expo-video` é módulo nativo e exige novo build para entrar no APK; a miniatura do PDF não mostra o conteúdo do arquivo; duração, páginas e tamanho são dado de exemplo até a API ter os campos (`TODO.md` 1.6 e 5.26); um PDF que o servidor não entrega só aparece como erro dentro do navegador do sistema (`TODO.md` 5.28). **Estado:** fechada; implementada na Fase 4, ainda sem conferência em aparelho (`TODO.md` 5.29).

### 7.4 Notificações push

```mermaid
sequenceDiagram
    autonumber
    participant U as Teacher
    participant A as App
    participant OS as Device OS
    participant API as Backend
    participant EX as Expo Push

    Note over A: after first login
    A->>OS: request notification permission
    OS->>U: system dialog
    U-->>OS: allow
    A->>OS: getExpoPushToken(projectId)
    OS-->>A: ExponentPushToken[...]
    A->>API: POST /notifications/devices/
    API-->>A: 201

    Note over API,EX: 25 to 30 min before the activity
    EX->>OS: push notification
    OS->>U: display
    U->>A: taps notification
    A->>A: deep link to lesson-plans/activities/[id]
```

**Detalhes que costumam ser esquecidos:**

- **`extra.eas.projectId` precisa existir no `app.json`.** Sem ele, `getExpoPushToken` não funciona. Gravado pelo `eas init`.
- **Adicionar o plugin `expo-notifications`** à lista de `plugins` do `app.json`.
- **Pedir permissão depois do login, não na abertura.** Permissão pedida antes de o usuário entender o app é permissão negada — e no iOS, negada uma vez, só volta pelos ajustes do sistema.
- **Registrar o token a cada login.** O backend faz `update_or_create` pelo token; ele muda em reinstalação e em troca de aparelho.
- **Deep link ao tocar.** A notificação precisa levar o `activity_id` no payload e abrir a tela certa. O `scheme` já está configurado. Notificação que só abre a home desperdiça o propósito dela.
- **Desregistrar no logout.** Sem isso, o próximo usuário do aparelho recebe as notificações do anterior.
- **Testar em aparelho físico.** Simulador de iOS não recebe push, e o comportamento em Expo Go difere do de um development build — **conferir a documentação do SDK 57 antes de assumir que funciona**. Fazer esse teste na semana 5, não na 11.

---

## 8. Estado e offline

```ts
// src/lib/query-client.ts
const persister = createAsyncStoragePersister({ storage: AsyncStorage })

<PersistQueryClientProvider client={queryClient} persistOptions={{ persister }}>
```

**Cache persistido é o que faz o app abrir com conteúdo** em vez de tela vazia, mesmo sem rede.

| Escopo | Comportamento offline |
|---|---|
| Cronograma da semana | **Legível do cache** — requisito |
| Planos já gerados | Legíveis do cache |
| Bem-estar | Lista legível; mídia depende de rede |
| Criar aula, atividade, plano | **Requer rede.** Mensagem clara, sem fila de escrita |

**Escrita offline com sincronização fica fora do MVP** — resolução de conflito é um projeto próprio. O que o app deve fazer é dizer isso ao usuário, não falhar em silêncio.

**Chaves de cache em um lugar só:**

```ts
// src/api/query-keys.ts
export const queryKeys = {
	lessons: (after: string, before: string) => ["lessons", after, before] as const,
	lessonPlans: ["lesson-plans"] as const,
	lessonPlan: (id: string) => ["lesson-plans", id] as const,
	wellbeingModules: ["wellbeing", "modules"] as const,
}
```

Chave inline duplicada é cache que não invalida — e isso aparece como "criei a aula e ela não apareceu na lista".

> O bloco acima é a proposta inicial. As chaves atuais estão em `src/api/query-keys.ts`, que é a referência. Estado em 24 de outubro de 2026:
>
> | Chave | Valor | Uso |
> |---|---|---|
> | `me` | `["me"]` | Usuário logado (`GET /auth/me/`). "Alterar Meus Dados" grava nela a resposta do `PATCH /auth/me/` (`useUpdateCurrentUser`), sem nova busca |
> | `lessonsAll` | `["lessons"]` | Prefixo de toda chave de aula. Desde o commit `f32e726`, criar e editar aula não invalidam mais por ele: a resposta vira o detalhe em cache, e só `lessonWindows` é invalidado |
> | `lessonWindows` | `["lessons", "window"]` | Prefixo das listas de aulas por janela; é por ele que o detalhe procura a aula já carregada em qualquer janela |
> | `lessonsInWindow(window)` | `["lessons", "window", startsAfter, startsBefore]` | Aulas de uma janela (`useLessonsInWindow`, §7.2): o dia de Minhas Aulas, a semana da Agenda, o dia do Início e as opções de "Vincular a uma aula". Desde 24 de outubro de 2026 (commit `86b3dde`), no lugar de `lessons(...)` e `lessonsList`, que saíram |
> | `lesson(id)` | `["lessons", "detail", id]` | Detalhe da aula; o segmento `"detail"` o separa das janelas |
> | `activitiesAll` | `["activities"]` | Prefixo de toda chave de atividade; é o que a exclusão invalida, menos o detalhe da atividade excluída |
> | `activityLists` | `["activities", "list"]` | Prefixo das listas de atividades; é por ele que o detalhe procura a atividade já carregada em qualquer filtro, e o que criar e editar invalidam (a resposta vira o detalhe em cache). Desde 24 de outubro de 2026 (commit `f32e726`) |
> | `activitiesList(filter)` | `["activities", "list", filter]` | Atividades de um filtro, de todas as páginas: `"all"`, `"with-lesson"` ou `"standalone"`, enviado à API como `?has_lesson=` (ausente, `true` ou `false`). Desde 24 de outubro de 2026 (commit `f32e726`), no lugar de `activitiesList` sem filtro, que era `["activities", "list"]`; a lista não lê mais essa entrada do cache persistido (`TODO.md` 1.5 e 5.51) |
> | `activity(id)` | `["activities", "detail", id]` | Detalhe da atividade |
> | `lessonPlans` | `["lesson-plans"]` | Prefixo das chaves de plano |
> | `lessonPlansList` | `["lesson-plans", "list"]` | Lista paginada de "Meus Planos de Aula", uma busca só que acumula as páginas pedidas; é também o prefixo das listas filtradas, e criar e tentar de novo invalidam por ele as duas |
> | `lessonPlansListWith({ search, subject })` | `["lesson-plans", "list", search ?? null, subject ?? null]`; sem filtro, `["lesson-plans", "list"]` | Lista de "Meus Planos de Aula" com busca por título e filtro por disciplina feitos pela API (`?search=` e `?subject=`), uma chave por combinação. Desde 24 de outubro de 2026 (commit `0fbffcf`) |
> | `lessonPlansAll` | `["lesson-plans", "all"]` | Todos os planos, para o vínculo da aula e o título do plano vinculado |
> | `lessonPlan(id)` | `["lesson-plans", id]` | Detalhe do plano |
> | `wellbeingCategories` | `["wellbeing", "categories"]` | Categorias de bem-estar |
> | `wellbeingModules` | `["wellbeing", "modules"]` | Prefixo de toda chave de módulo de bem-estar (listas e detalhe) |
> | `wellbeingModuleLists` | `["wellbeing", "modules", "list"]` | Prefixo das listas de módulos; é por ele que o detalhe procura o módulo já carregado em qualquer categoria (`newestCachedItem`, em `src/api/cached-item.ts`, que fica com a lista buscada por último). Desde 24 de outubro de 2026 (commit `dcf943e`) |
> | `wellbeingModulesList(categoryId)` | `["wellbeing", "modules", "list", categoryId]` | Módulos de uma categoria, de todas as páginas, com `?category=`; `null` é "Todos", sem o parâmetro. A lista anterior fica na tela até a nova chegar (`keepPreviousData`). Desde 24 de outubro de 2026 (commit `dcf943e`), no lugar de `wellbeingModules` como chave da lista inteira (`TODO.md` 1.6 e 5.53) |
> | `wellbeingModule(id)` | `["wellbeing", "modules", "detail", id]` | Detalhe do módulo; o segmento `"detail"` o separa das listas. Era `["wellbeing", "modules", id]` até 24 de outubro de 2026 (commit `dcf943e`) |
> | `dailySummaries` | `["reports", "daily-summary"]` | Prefixo dos resumos de "Atividade do dia". É invalidado, sem segurar a mutação, por `useCreateLessonPlan` e `useDeleteLessonPlan` (`src/api/lesson-plans.ts`; "Tentar novamente" não) e por `useCreateLesson`, `useUpdateLesson`, `useCreateActivity`, `useUpdateActivity` e `useDeleteActivity` (`src/api/schedule.ts`). Desde 24 de outubro de 2026 (commit `5988fca`) |
> | `dailySummary(window)` | `["reports", "daily-summary", startsAfter, startsBefore]` | Resumo de uma janela (`useDailySummary`, `GET /reports/daily-summary/`); o Início pede a de hoje |
> | `notifications` | `["notifications"]` | Lista do sino (`useNotifications`, `useInfiniteQuery` de `GET /notifications/`), uma busca só que acumula as páginas pedidas; buscada só com o sino aberto |
>
> As chaves de detalhe começam pelo prefixo da lista, para a invalidação da lista alcançar os dois.

**Escrita sem conexão: `useCanWrite`.** `src/hooks/use-can-write.ts` é o ponto único que decide se uma tela oferece as ações que gravam no servidor (criar, editar, excluir, vincular, cancelar). Hoje `useCanWrite()` devolve o mesmo que `useIsOnline()`: estado de rede desconhecido conta como online, e, se a rede de fato faltar, o envio falha com a mensagem de conexão. Como não há fila de escrita, o padrão das telas, desde a Fase 8 (15 de outubro de 2026), é:

1. O `OfflineNotice` explica que criar ou editar exige conexão. Nas telas que leem do servidor, ele vem do `QueryStateView`; na conversa de "Criar Plano com IARA", que não lê nada, a tela o mostra no topo.
2. O botão de envio e as ações que gravam ficam desabilitados, inclusive o botão de confirmação de um modal já aberto, porque a conexão pode cair com ele na tela.
3. Os campos continuam editáveis, com o que já foi digitado.
4. Ações que só leem ("Atualizar", "Carregar mais planos") e abrir a tela de edição continuam liberadas.

`LessonForm` e `ActivityForm` chamam o hook por dentro; as telas o chamam para as demais ações. Para isso, `ConfirmModal` e `ActionMenu` aceitam `disabled` em cada ação, e `LessonPlanGenerationStatus`, a prop `isRetryDisabled`. A lista de ações bloqueadas por tela está em `.claude/skills/iara-app-ui/references/screens.md`.

---

## 9. Interface

**NativeWind + Tailwind**, já configurado. Os tokens do design ficam em `constants/theme.ts` e são espelhados em `tailwind.config.js`; os componentes do template (`themed-text`, `themed-view`) foram removidos, e os primitivos crescem em `components/ui/`.

- **Tema em um arquivo.** Cor solta em `className` é o começo do design inconsistente. Estender `tailwind.config.js` com as cores do tema e usar os tokens.
- **Componentes de domínio em `src/components/`** — `lesson-card.tsx`, `activity-item.tsx`, `plan-status-badge.tsx` — compostos sobre os primitivos de `components/ui/`.
- **Estados vazios em toda lista.** "Nenhuma aula esta semana" é diferente de tela em branco, e é o que a banca vê se o seed estiver vazio.
- **Área de toque mínima de 44pt.** É o defeito de usabilidade mais comum em app feito por quem desenvolve no simulador com mouse.
- **Todo texto exibido é em português.** Só o código é em inglês.
- **Só o tema claro por enquanto.** O design não define tema escuro. O `app.json` ainda está com `userInterfaceStyle: "automatic"`, herdado do template.

---

## 10. Configuração

O `app.json` atual está no padrão do template. **O que falta antes do primeiro build de verdade:**

```jsonc
{
  "expo": {
    "name": "Professores IA",              // hoje: "iara-mobile"
    "slug": "iara-mobile",
    "scheme": "iara",                      // já existe — usado pelo deep link
    "extra": { "eas": { "projectId": "..." } },   // já definido — push não funciona sem
    "plugins": [
      "expo-router",
      "expo-splash-screen",
      "expo-notifications",                // FALTA
      "expo-secure-store"                  // já adicionado
    ],
    "ios": { "bundleIdentifier": "br.edu.cesmac.iara" },   // já definido
    "android": { "package": "br.edu.cesmac.iara" }         // já definido
  }
}
```

**`package` e `bundleIdentifier` são definitivos na prática.** Definir na semana 1 e não mexer.

---

## 11. Build e distribuição

Sem loja de aplicativos.

```jsonc
// eas.json
{
  "build": {
    "development": { "developmentClient": true, "distribution": "internal" },
    "preview": {
      "distribution": "internal",
      "android": { "buildType": "apk" }
    }
  }
}
```

| Perfil | Gera | Para quê |
|---|---|---|
| `development` | Development build | Desenvolvimento com push funcionando |
| `preview` | **APK** | Entrega, banca, instalação direta |

```bash
eas build -p android --profile preview     # APK
bun run start                              # dev
```

**Cronograma de build — a parte que atrasa projeto:**

| Semana | O quê | Por quê |
|---|---|---|
| **2** | Primeiro `eas build`, mesmo com o app vazio | Descobrir fila do plano gratuito e erro de configuração cedo |
| **5** | Development build com push funcionando em aparelho físico | Push é a funcionalidade com mais partes móveis |
| **11** | APK final | Semana 11, não 12 |

> A fila do EAS no plano gratuito pode levar horas em horário de pico. Descobrir isso na véspera da apresentação é evitável por uma tarde de trabalho na semana 2.

---

## 12. Testes

Teste de UI em React Native custa caro e rende pouco em um MVP de 3 meses. **Concentrar onde há lógica de verdade:**

| Prioridade | O quê | Como |
|---|---|---|
| **Alta** | `src/lib/dates.ts` | Teste puro. É onde o bug de fuso mora |
| **Alta** | `src/auth/refresh-queue.ts` | Simular 401 concorrentes e garantir um único refresh |
| Média | Hooks de API | Mock do `client` |
| Baixa | Telas | Só o caminho crítico de login |

No CI: `biome ci` e `tsc --noEmit` — **isso pega mais defeito por minuto do que qualquer teste de tela**, principalmente com os tipos gerados do schema. O workflow roda em pull request e inclui os testes com cobertura: ver [`docs/ci.md`](../ci.md).

> **Regra de cobertura vigente.** A tabela acima indica onde o risco se concentra, mas a exigência em vigor é a da [§5 do `CLAUDE.md`](../../CLAUDE.md#5-testes-e-cobertura): todo arquivo de código novo nasce com teste e com no mínimo 90% de cobertura. Em caso de conflito, vale o `CLAUDE.md`.

**Onde fica o teste.** Ao lado do arquivo testado (`nome.test.ts` ou `nome.test.tsx`). A exceção são os arquivos de rota: o Expo Router trata todo `.tsx` dentro de `src/app/` como rota, então os testes de rota ficam em `src/__tests__/app/`.

---

## 13. Riscos específicos do mobile

Este repositório concentra o risco do projeto.

| Risco | Probabilidade | Mitigação |
|---|---|---|
| Tipos de API escritos à mão divergirem do backend | **Alta** | `bun run gen:api` + `strict` no TS. Nunca editar `types.gen.ts` |
| Push não funcionar até tarde | **Alta** | `projectId` e plugins no `app.json` na semana 1; development build em aparelho físico na semana 5 |
| Bug de fuso na exibição de horário | **Alta** | Toda conversão em `src/lib/dates.ts`; testes com data fixa |
| Fila do EAS atrasar a entrega | Média | Primeiro build na semana 2 |
| Deslogar sozinho por refresh concorrente | Média | Fila de refresh (§6) |
| Polling drenar bateria | Média | Pausa em background + desistência em ~3 min |
| Backend não pronto e mobile parado | **Alta** | Contrato congelado na semana 3–4; desenvolver contra mock |

**A mitigação mais importante é a última.** Com dois repositórios e dois desenvolvedores, esperar o backend ficar pronto custa um mês de três. Assim que o schema for publicado, o app trabalha contra mock.

---

## 14. Checklist inicial

- [ ] `name`, `slug` e nome da pasta alinhados (§0.2)
- [x] `bundleIdentifier` e `package` definidos e congelados
- [x] `extra.eas.projectId` no `app.json`
- [ ] Plugins `expo-notifications` e `expo-secure-store` adicionados — só `expo-secure-store` está no `app.json`
- [x] `strict: true` no `tsconfig.json`
- [x] Grupos `(auth)` e `(app)` criados em `src/app/`
- [x] `@tanstack/react-query` instalado, provider montado com persistência
- [ ] `bun run gen:api` gerando `src/api/types.gen.ts` e commitado — script e arquivo existem; falta o commit e rodar contra o backend no ar
- [x] `client.ts` com Bearer, tradução de erro e fila de refresh — a fila fica em `src/auth/refresh-queue.ts`, ligada ao `client.ts` por `bindApiAuth`
- [x] Tokens em `expo-secure-store`; cache em `AsyncStorage`
- [x] `src/lib/dates.ts` como único ponto de conversão UTC → local
- [x] Tema em `tailwind.config.js` a partir de `constants/theme.ts` — os dois arquivos repetem os mesmos valores, e `theme.test.ts` confere a concordância
- [ ] Login funcionando contra o backend local pelo IP da LAN
- [ ] Registro de token de push após o login
- [x] `eas.json` criado e primeiro `eas build --profile preview` executado
- [x] CI com `biome ci` e `tsc --noEmit`
- [x] `README` substituindo o template do `create-expo-app`

---

## 15. Pendências de projeto em aberto

O app é a peça menos afetada — por construção, ele conhece uma URL e um schema.

| Item | Impacto neste repo |
|---|---|
| Provedor de LLM | **Nenhum.** O app não conhece o LLM |
| Infraestrutura de produção | Uma variável: `EXPO_PUBLIC_API_BASE_URL` |
| Publicação em loja | Se virar exigência: contas, política de privacidade e revisão — replanejamento |
| Provedor de storage de mídia | Nenhum. A URL vem pronta da API |
