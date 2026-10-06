# Componentes recorrentes do app IARA

Fonte: PDF de design, páginas 2 a 11. Os nomes são proposta, em inglês e `PascalCase` (arquivo em `kebab-case`). ⚠️ = a confirmar.

Primitivos ficam em `src/components/ui/`; componentes de domínio em `src/components/`. Bloco visual que aparece pela segunda vez vira componente; variação visual vira `variant`, não componente novo.

## Já existem no template

| Arquivo | Situação |
|---|---|
| `themed-text.tsx`, `themed-view.tsx` | Manter o padrão e crescer a partir deles (`architecture-mobile.md` §9) |
| `ui/collapsible.tsx` | Primitivo do template; usar se o design pedir |
| `animated-icon.tsx` | Splash do Expo — será substituído pelo da IARA |
| `app-tabs.tsx` | Barra com duas abas do template — será substituída pela de cinco abas |
| `hint-row.tsx`, `web-badge.tsx`, `external-link.tsx` | Do template; sem uso no design |

## Primitivos (`src/components/ui/`)

| Componente | Descrição | Onde aparece |
|---|---|---|
| `Button` | Pílula, largura do conteúdo. `variant`: `primary` (fundo `primary`), `outline` (contorno), `destructive` (fundo `destructive`), `destructive-outline` ("Sair"), `neutral` (cinza, "Cancelar" do modal), `text` (só texto) | Todas as telas |
| `TextField` | Rótulo acima, campo com fundo `surface-form`, mensagem de erro abaixo | Formulários |
| `PasswordField` | `TextField` com ícone de olho para mostrar/ocultar | Login, Nova senha |
| `SelectField` | Campo com seta, abre lista de opções | Turma, "Vincular Plano de aula", "Vincular a uma aula" |
| `DateField` / `TimeField` | Campo com ícone de calendário ou relógio. ⚠️ Seletor nativo ou próprio não definido | Aulas, Atividades |
| `Chip` | Pílula pequena. `variant`: `filter` (selecionável), `status`, `tag` (categoria) | Filtros, status do plano, categoria de bem-estar |
| `IconButton` | Só ícone, com área de toque de 44pt e rótulo acessível | Voltar, lápis, lixeira, olho, sino, lupa, "+" |
| `ConfirmModal` | Cartão centralizado sobre conteúdo desfocado, título, texto e ação | Confirmações e avisos |
| `EmptyState` | Mensagem e ação opcional | Listas vazias |
| `SectionTitle` | Título de bloco ("Planos recentes", "Cuide-se", "Compromissos de hoje") | Início, Agenda, Bem-Estar |

## Layout (`src/components/`)

| Componente | Descrição |
|---|---|
| `CurvedHeader` | Cabeçalho `primary-dark` de borda curva: voltar à esquerda, título à direita, área opcional para conteúdo extra (avatar, seletor de data, perfil) |
| `HomeHeader` | Variante da aba Início: saudação, sino e contadores |
| `TabBar` | Cinco abas, círculo `primary` na ativa |
| `Screen` | Moldura com área segura, rolagem e folga para a barra de abas |

## Domínio (`src/components/`)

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
