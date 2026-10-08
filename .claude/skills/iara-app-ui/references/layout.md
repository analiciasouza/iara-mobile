# Layout do app IARA

Fonte: PDF de design, páginas 2 a 11, e o código em `src/components/` e `src/app/(app)/`. ⚠️ = a confirmar. Em caso de diferença entre esta referência e o código, vale o código.

Cabeçalho curvo, barra de abas, moldura de tela e modal existem desde a Fase 2 (8 de outubro de 2026), mas só rodaram no Jest: nada foi visto em aparelho ou emulador (`TODO.md` 5.19).

## Três molduras de tela

| Moldura | Onde | Composição |
|---|---|---|
| Autenticação | Login, Esqueceu a senha, E-mail enviado, Nova senha | Fundo branco, sem cabeçalho curvo e sem barra de abas |
| Início | Aba Início | Cabeçalho curvo alto, com saudação e contadores dentro dele; barra de abas |
| Interna | Todas as outras telas | Cabeçalho curvo padrão; conteúdo rolável; barra de abas |

A barra de abas vem do layout de rota (`src/app/(app)/_layout.tsx`); nenhuma tela monta a sua. O cabeçalho é passado pela tela ao `Screen`, na prop `header`: os layouts de rota usam `headerShown: false`.

## Cabeçalho curvo (telas internas)

Componente `CurvedHeader`, em `src/components/curved-header.tsx`.

- Fundo `primary-dark`, com a **borda inferior curva**.
- Seta de voltar à esquerda, só quando a tela passa `onBackPress`; **nome da tela à direita**, em `on-primary`, no estilo `header-title`.
- Margem lateral de 32 (`px-five`).
- O cabeçalho cobre a área segura superior: a cor vai até o topo da tela e o conteúdo fica abaixo do entalhe.
- Declara a barra de status clara (`expo-status-bar`, `style="light"`). As telas de autenticação, sem cabeçalho curvo, vão precisar declarar a escura ⚠️.

| Medida | Token | Valor |
|---|---|---|
| Altura no centro, abaixo da área segura | `header` | 88 |
| Profundidade da curva | `header-curve` | 20 |
| Altura mínima da parte reta | `header` − `header-curve` | 68 |

Valores medidos no PDF e confirmados pela usuária em 8 de outubro de 2026. No PDF a profundidade varia entre 17 (telas de Aulas) e 27 (telas de Atividades); o app usa 20 em todas.

A curva é um SVG (`react-native-svg`) logo abaixo da parte reta, com largura de 100% e altura `header-curve`:

- `viewBox` de `0 0 100 20` com `preserveAspectRatio="none"`: o desenho estica até a largura da tela e mantém a profundidade.
- Caminho `M0 0 H100 Q50 40 0 0 Z`, preenchido com `primary-dark`. O ponto de controle fica ao dobro da profundidade, porque a curva quadrática passa pela metade do caminho até ele.
- O SVG fica fora da árvore de acessibilidade.

Conteúdo extra (`children`) fica **abaixo da linha do título**, ainda dentro do fundo verde. Variações vistas no design:

- "Minhas Aulas": seletor de data em pílula dentro do cabeçalho.
- "Meu Perfil": foto, nome, e-mail e botão "Configurações" dentro do cabeçalho.
- "Criar Plano com IARA": avatar da IARA **ao lado da seta**. ⚠️ O `CurvedHeader` não tem espaço para isso hoje (`TODO.md` 2.21).

## Cabeçalho da aba Início (planejado)

`HomeHeader` ainda não existe.

- Mesma cor e curva, porém mais alto.
- Linha 1: foto, "Olá, {nome}!" com o e-mail abaixo ⚠️, sino à direita.
- Linha 2: título "Atividade do dia" e três cartões de contador sobrepostos à parte inferior do cabeçalho.

## Telas de autenticação

- Login: logotipo IARA centralizado no topo; título "Bem-Vindo" e formulário alinhados à esquerda.
- Esqueceu a senha, E-mail enviado e Nova senha: seta de voltar à esquerda e o texto "Voltar" à direita, sem fundo verde.
- Os campos usam a variante `filled` de `TextField` e `PasswordField` (fundo `surface-input`).

## Barra de abas

`src/app/(app)/_layout.tsx` usa `Tabs` do `expo-router` e passa o componente próprio `TabBar` (`src/components/tab-bar.tsx`) na prop `tabBar`.

| Ordem | Aba | Rota | Rótulo acessível | Ícone do Lucide |
|---|---|---|---|---|
| 1 | Início | `index` | "Início" | `house` |
| 2 | Planos de Aula | `lesson-plans` | "Planos de Aula" | `notebook-text` |
| 3 | Agenda | `schedule` | "Agenda" | `calendar-days` |
| 4 | Bem-Estar | `wellbeing` | "Bem-Estar" | `sprout` |
| 5 | Perfil | `profile` | "Perfil" | `user-round` |

- **Só ícones**, sem rótulo de texto visível (decisão de 8 de outubro de 2026). Cada aba tem papel `tab`, `accessibilityLabel` com o nome dela e estado `selected`.
- A aba ativa recebe um **círculo `accent`** (`#17A4B2`) de 44 (`tab-indicator`) atrás do ícone, que fica em `on-primary`. É `accent`, não `primary`, como medido nas telas do PDF. Ícone inativo em `text`.
- Altura de 64 (`tab-bar`), mais a área segura inferior; fundo `background` e linha superior `border`.
- A ordem das abas é a da lista `TABS` em `tab-bar.tsx`, não a ordem em que o Expo Router descobre os arquivos.
- Tocar na aba já ativa emite `tabPress`: é por ele que a pilha da aba volta para a primeira tela.
- Cada pasta de aba (`lesson-plans/`, `schedule/`, `wellbeing/`, `profile/`) tem um `_layout.tsx` com `Stack`. As telas de segundo nível entram nessa pilha e mantêm a aba de origem ativa (ex.: "Minhas Aulas" e "Minhas Atividades" com a aba Planos de Aula ativa).
- ⚠️ O Lucide não tem lótus: a aba Bem-Estar usa `sprout`. O círculo branco com sombra da aba Início inativa não foi feito (`TODO.md` 2.20).
- ⚠️ Uma rota criada direto em `(app)/` vira irmã das abas: barra visível e nenhuma aba selecionada. É o caso previsto para `enable-reminders` (`TODO.md` 5.20). Antes de criar rota nesse nível, **pare e pergunte**.

## Moldura de tela e área segura

Componente `Screen`, em `src/components/screen.tsx`. Usa `react-native-safe-area-context`.

| Borda | Quem reserva a área segura |
|---|---|
| Superior, com `header` | O `CurvedHeader`, que estende a cor até o topo |
| Superior, sem `header` | O `Screen` |
| Inferior, dentro das abas | A `TabBar`. Ela ocupa espaço no layout, abaixo da tela, então o `Screen` **não soma** folga inferior |
| Inferior, fora das abas | O `Screen` |

- O `Screen` descobre que está dentro das abas pelo `BottomTabBarHeightContext` de `expo-router/tabs`.
- Margem lateral de 32 (`px-five`) no conteúdo; fundo `background`.
- `scrollable` (padrão `true`) envolve o conteúdo em `ScrollView`. Desligue quando o conteúdo já rola sozinho: lista virtualizada dentro de `ScrollView` perde a virtualização.
- Teclado: `KeyboardAvoidingView` com `behavior="padding"`, e `keyboardShouldPersistTaps="handled"` para o primeiro toque no botão de envio não só fechar o teclado. ⚠️ Não conferido no Android.
- ⚠️ O `Screen` não aplica espaçamento vertical entre a curva e o conteúdo: o valor não está definido (`TODO.md` 2.21). Quem dá o respiro hoje é a tela.

## Modais

Base `ModalCard`, em `src/components/ui/modal-card.tsx`; a confirmação é o `ConfirmModal`.

- Cartão **`surface-form`** (não branco), de raio `rounded-card`, centralizado sobre a película **`scrim`** (`text` a 50%). **Sem desfoque** e sem `expo-blur`, por decisão da usuária em 8 de outubro de 2026. Diverge do PDF, que mostra fundo claro desfocado.
- A película cobre a barra de status e respeita a área segura; o cartão ocupa a largura da tela menos a margem de 32.
- Confirmação só fecha por escolha explícita: tocar fora não faz nada. A lista do `SelectField` e o seletor de data do iOS fecham ao tocar fora.
- Voltar do Android e o gesto de escape do leitor de tela no iOS chamam `onRequestClose`.
- Título em forma de pergunta ou aviso, texto curto e **um botão de ação forte**; a ação secundária, quando existe, vem acima dele, em `neutral`.
- Exemplos do design: "Seu plano de aula está sendo criado nesse momento!" / "Ok, Entendi."; "Tem certeza que deseja cancelar esta aula?" / "Ok, Cancelar aula." (botão `destructive`); "Excluir esta atividade?" com "Cancelar" (cinza) e "Excluir" (`destructive`); "Lembrete ativado!" / "Entendi".

## Padrões de conteúdo

- Botão principal em pílula, ocupando a largura do conteúdo.
- Listas em cards com ícone à esquerda, título, subtítulo e seta ou ações à direita.
- Formulários em blocos com título de seção ("Informações Básicas", "Vincular Plano de aula") sobre fundo `surface-form` e raio `rounded-card`; rótulo acima do campo; asterisco vermelho no que é obrigatório. Dentro do bloco, os campos usam a variante `outlined`.
- Filtros em fileira horizontal de chips, rolável.

## Splash

Sequência de 10 quadros em que a estrela do logotipo gira e muda de cor até se encaixar ao lado do nome "IARA". A animação do template do Expo (`animated-icon.tsx`) foi removida; a da IARA ainda não foi implementada e deve respeitar "reduzir movimento". O splash estático do `app.json` ainda usa a imagem do template.
