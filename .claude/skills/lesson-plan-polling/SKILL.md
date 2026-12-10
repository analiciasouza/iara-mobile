---
name: lesson-plan-polling
description: Geração assíncrona do plano de aula — POST devolve 202, o app navega e acompanha o status por polling de 3 s, pausa em background, desiste em cerca de 3 minutos e sempre dá saída para FAILED. Use em qualquer tela ou hook de criação ou detalhe de plano de aula.
user-invocable: false
---

# lesson-plan-polling

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §7.1. Em caso de dúvida, o doc prevalece.

## Passo a passo

1. `POST /lesson-plans/` devolve `202` com o `LessonPlan` inteiro, em `PENDING` e com `content` nulo. Envie só `title`, `subject`, `grade` e `topic`. Grave o plano devolvido no cache do detalhe (`queryKeys.lessonPlan(id)`) e siga para a tela de acompanhamento assim que o `202` chegar, sem esperar o modelo.
2. O detalhe usa `useQuery` com `refetchInterval` em função: `3000` enquanto `status` for `PENDING` ou `PROCESSING`, `false` nos demais.
3. O `refetchInterval` fica no hook da tela de detalhe, nunca em provider global — é o que faz o polling parar ao sair da tela.
4. Pausar em background: `AppState` suspende o polling com o app minimizado e retoma ao voltar.
5. Desistir depois de cerca de 3 minutos: parar o intervalo, trocar a mensagem para "Está demorando mais que o normal" e oferecer recarga manual.
6. `COMPLETED`: renderizar `content`. `FAILED`: mostrar `error_message` e o botão que chama `POST /lesson-plans/{id}/retry/`. Tela de erro sem ação não é aceitável.
7. `429` no `POST`: mensagem de limite diário (skill `form-errors`). Nunca repetir o `POST` automaticamente.
8. O percentual de progresso do design não existe na API, porque o modelo não informa progresso. É regra definitiva do app, por decisão da usuária em 21 de outubro de 2026, e não mock: `lessonPlanProgressPercent` em `src/lib/lesson-plan-progress.ts` devolve 100 em `COMPLETED`, 40 em `PENDING` e `PROCESSING` e `null` (sem percentual) em `FAILED`.

## Checagem antes de terminar

O hook tem teste para: intervalo ativo em `PENDING`/`PROCESSING`, intervalo desligado em `COMPLETED`/`FAILED`, e caminho de `retry`.
