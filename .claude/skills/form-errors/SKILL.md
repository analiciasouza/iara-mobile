---
name: form-errors
description: Formulários com react-hook-form + zod que levam o erro de validação do backend (error.details) para o campo e tratam cada code da API com a mensagem certa. Use sempre que for criar ou revisar formulário ou tratamento de erro de API.
user-invocable: false
---

# form-errors

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §5.3 e §1 (stack de formulário). Em caso de dúvida, o doc prevalece.

## Passo a passo

1. Formulário usa `react-hook-form` com schema `zod`. O `zod` valida formato e obrigatoriedade para dar retorno rápido; a regra de negócio continua no backend.
2. Mensagens de validação em pt-BR, específicas ("Informe a data da aula"), nunca o nome do campo em inglês.
3. Ao receber erro da API, trate pelo `code` da exceção tipada de `client.ts`:

   | `code` | O que fazer |
   |---|---|
   | `VALIDATION` | `setError` em cada campo de `details`; erro sem campo correspondente vai para um alerta no formulário |
   | `UNAUTHENTICATED` | Não tratar na tela: o `client.ts` cuida do refresh |
   | `FORBIDDEN` | Mensagem e voltar |
   | `NOT_FOUND` | Mensagem de item não encontrado e voltar à lista |
   | `RATE_LIMITED` | Mensagem específica: "Você atingiu o limite de gerações de hoje" |
   | rede indisponível | Estado sem conexão (skill `screen-states`) |

4. A mensagem exibida é a `message` do backend (já em pt-BR) ou um texto próprio em pt-BR. Nunca exiba `code`, status HTTP ou stack.
5. Botão de envio fica desabilitado e indica progresso enquanto a mutação está pendente; o formulário não é limpo em caso de erro.

## Checagem antes de terminar

Cada formulário novo tem teste do caminho de erro `VALIDATION` (mensagem aparece no campo) e do botão desabilitado durante o envio.
