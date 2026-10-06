# Layout do app IARA

Fonte: PDF de design, páginas 2 a 11. ⚠️ = a confirmar.

## Três molduras de tela

| Moldura | Onde | Composição |
|---|---|---|
| Autenticação | Login, Esqueceu a senha, E-mail enviado, Nova senha | Fundo branco, sem cabeçalho curvo e sem barra de abas |
| Início | Aba Início | Cabeçalho curvo alto, com saudação e contadores dentro dele; barra de abas |
| Interna | Todas as outras telas | Cabeçalho curvo padrão; conteúdo rolável; barra de abas |

Nenhuma tela monta cabeçalho ou barra de abas próprios: os dois vêm do layout de rota (`src/app/(app)/_layout.tsx` e layouts de pilha).

## Cabeçalho curvo (telas internas)

- Fundo `primary-dark`, com a **borda inferior curva**. ⚠️ Raio e altura da curva não especificados.
- Seta de voltar à esquerda; **nome da tela à direita**, em `on-primary`.
- Variações vistas no design:
  - "Criar Plano com IARA": avatar da IARA ao lado da seta.
  - "Minhas Aulas": seletor de data em pílula dentro do cabeçalho.
  - "Meu Perfil": foto, nome, e-mail e botão "Configurações" dentro do cabeçalho.
- O cabeçalho cobre a área segura superior: a cor vai até o topo da tela e o conteúdo fica abaixo do entalhe.

## Cabeçalho da aba Início

- Mesma cor e curva, porém mais alto.
- Linha 1: foto, "Olá, {nome}!" com o e-mail abaixo ⚠️, sino à direita.
- Linha 2: título "Atividade do dia" e três cartões de contador sobrepostos à parte inferior do cabeçalho.

## Telas de autenticação

- Login: logotipo IARA centralizado no topo; título "Bem-Vindo" e formulário alinhados à esquerda.
- Esqueceu a senha, E-mail enviado e Nova senha: seta de voltar à esquerda e o texto "Voltar" à direita, sem fundo verde.

## Barra de abas

- **Cinco abas**, nesta ordem: Início (casa), Planos de Aula (livro), Agenda (calendário), Bem-Estar (planta/lótus), Perfil (pessoa).
- A aba ativa recebe um **círculo `primary`** atrás do ícone.
- ⚠️ O design mostra só ícones, sem rótulo de texto visível. Cada aba precisa de `accessibilityLabel` com o nome dela, com ou sem rótulo visual.
- Fundo claro, presa ao rodapé, respeitando a área segura inferior.
- Telas de segundo nível mantêm a aba de origem ativa (ex.: "Minhas Aulas" e "Minhas Atividades" com a aba Planos de Aula ativa).
- ⚠️ A barra de abas ainda não existe: `src/app/(app)/_layout.tsx` é um `Stack`. O componente de abas não está definido; se a opção escolhida não permitir o círculo da aba ativa, **pare e pergunte**.

## Área segura

- Usar `react-native-safe-area-context` (já instalado): topo sob o cabeçalho, base sob a barra de abas.
- Conteúdo rolável recebe folga inferior para a barra de abas não cobrir o último item.
- Formulários: o teclado não cobre o campo em foco nem o botão de envio.

## Modais de confirmação

- Cartão branco centralizado sobre o conteúdo **desfocado**. ⚠️ Intensidade do desfoque não especificada; o projeto tem `expo-glass-effect` instalado, sem decisão de usá-lo aqui.
- Título em forma de pergunta ou aviso, texto curto e **um botão de ação forte**.
- Exemplos: "Seu plano de aula está sendo criado nesse momento!" / "Ok, Entendi."; "Tem certeza que deseja cancelar esta aula?" / "Ok, Cancelar aula." (botão `destructive`); "Excluir esta atividade?" com "Cancelar" (cinza) e "Excluir" (`destructive`); "Lembrete ativado!" / "Entendi".

## Padrões de conteúdo

- Botão principal em pílula, ocupando a largura do conteúdo.
- Listas em cards com ícone à esquerda, título, subtítulo e seta ou ações à direita.
- Formulários em blocos com título de seção ("Informações Básicas", "Vincular Plano de aula") sobre fundo `surface-form`; rótulo acima do campo; asterisco vermelho no que é obrigatório.
- Filtros em fileira horizontal de chips, rolável.

## Splash

Sequência de 10 quadros em que a estrela do logotipo gira e muda de cor até se encaixar ao lado do nome "IARA". A animação do template do Expo (`animated-icon.tsx`) foi removida; a da IARA ainda não foi implementada e deve respeitar "reduzir movimento". O splash estático do `app.json` ainda usa a imagem do template.
