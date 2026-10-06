---
name: native-accessibility
description: Acessibilidade nativa em React Native — papel, rótulo e estado em todo elemento interativo, área de toque mínima de 44pt, status nunca só por cor e suporte a leitor de tela e fonte ampliada. Use sempre que for criar ou revisar componente, formulário ou tela.
user-invocable: false
---

# native-accessibility

Regra de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §9 (área de toque de 44pt). **O restante desta skill é padrão do projeto, ainda não registrado em documento de decisão** — siga-o e sinalize ao usuário qualquer conflito com o design.

## Passo a passo

1. Elemento que responde a toque usa `Pressable` com `accessibilityRole` correto (`button`, `link`, `tab`, `checkbox`, `switch`). Nunca `View` com `onTouchEnd`.
2. **Área de toque mínima de 44 × 44pt.** Ícone menor que isso recebe `hitSlop` ou padding.
3. Botão só com ícone (voltar, lápis, lixeira, olho, sino, abas) tem `accessibilityLabel` em pt-BR. Ícone decorativo fica fora da árvore (`accessible={false}` / `importantForAccessibility="no"`).
4. Campo de formulário tem rótulo visível e `accessibilityLabel`; com erro, a mensagem é lida junto (`accessibilityHint` ou texto associado).
5. Estado é exposto: `accessibilityState` com `disabled`, `selected` (aba ativa, chip de filtro), `checked`, `busy`.
6. Status nunca só por cor: chip de status e aula cancelada sempre têm texto.
7. Mudança assíncrona relevante (erro de envio, plano concluído) é anunciada: `accessibilityLiveRegion` no Android e `AccessibilityInfo.announceForAccessibility` no iOS.
8. Modal prende o foco do leitor de tela (`accessibilityViewIsModal`) e fecha pelo gesto ou botão de voltar do sistema.
9. Texto respeita a fonte ampliada do sistema: não desligar `allowFontScaling`; o layout não corta texto a 200%.
10. Animação respeita "reduzir movimento" (`AccessibilityInfo.isReduceMotionEnabled`), inclusive o splash animado.
11. Contraste do par de tokens usado: 4,5:1 para texto e 3:1 para texto grande e ícone. Par do design abaixo disso → sinalizar ao usuário, não trocar a cor por conta própria.

## Checagem antes de terminar

Os testes encontram os elementos por papel e rótulo (`getByRole`, `getByLabelText`). Precisar de `testID` para achar um controle indica rótulo faltando.
