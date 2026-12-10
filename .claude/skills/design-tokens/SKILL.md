---
name: design-tokens
description: Mantém cor, tipografia, raio e espaçamento como tokens do tema em tailwind.config.js e src/constants/theme.ts, consumidos por classe NativeWind — sem cor literal nem valor arbitrário em tela ou componente. Use sempre que for escrever ou revisar estilo, cor ou tema.
user-invocable: false
---

# design-tokens

Regra de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §9 ("Tema em um arquivo"). Os valores estão na skill `iara-app-ui` (`references/tokens.md`).

## Passo a passo

1. O tema mora em dois arquivos que precisam concordar: `tailwind.config.js` (`theme.extend`) e `src/constants/theme.ts`. Token novo entra nos dois, com o mesmo nome.
2. Nome de token é semântico e em inglês (`primary`, `surface-form`, `destructive`), nunca o nome da cor (`green-700`) nem da tela.
3. Tela e componente usam só classe NativeWind de token (`bg-primary`, `text-on-primary`). Proibido: hexadecimal em `className` ou `style`, valor arbitrário (`p-[13px]`, `bg-[#0D9488]`).
4. `StyleSheet` só quando o NativeWind não cobre o caso (ex.: forma curva do cabeçalho); mesmo ali, a cor vem de `constants/theme.ts`.
5. **Só o tema claro por enquanto.** Não usar a variante `dark:` nem criar paleta escura: o design não a definiu. Organize os tokens de modo que acrescentar o tema escuro depois seja trocar valores, não reescrever telas.
6. Valor marcado "a confirmar" em `tokens.md` não é trocado por estimativa: pergunte ao usuário antes de fixar.
7. Os tokens de exemplo do template (`teste`, `teste2` e as cores atuais de `theme.ts`) são substituídos pelos do design, não mantidos ao lado.
8. Fonte nova exige instalar e carregar o arquivo de fonte — é dependência nova: peça autorização antes.

## Checagem antes de terminar

`grep -rnE "#[0-9a-fA-F]{3,8}" src/app src/components` não retorna cor literal. Nenhum `dark:` no diff.
