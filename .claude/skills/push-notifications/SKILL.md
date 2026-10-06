---
name: push-notifications
description: Notificações push com expo-notifications — permissão pedida depois do login, token registrado a cada login, deep link ao tocar e desregistro no logout. Use ao tocar em permissão de notificação, registro de aparelho ou tratamento de notificação recebida.
user-invocable: false
---

# push-notifications

Regras de origem: [`architecture-mobile.md`](../../../docs/architecture/architecture-mobile.md) §7.4 e §10. Em caso de dúvida, o doc prevalece.

## Passo a passo

1. Código em `src/push/`: `register-device.ts` e `notification-handlers.ts`.
2. **Pedir permissão depois do login, nunca na abertura do app**, e só depois de explicar o benefício (tela "Ativar lembretes" do design). No iOS, permissão negada só volta pelos ajustes do sistema.
3. Com a permissão concedida: obter o Expo push token (exige `extra.eas.projectId` no `app.json`) e enviar em `POST /notifications/devices/` com `expo_token` e `platform`.
4. **Registrar a cada login** — o token muda em reinstalação e troca de aparelho; o backend deduplica.
5. Ao tocar na notificação, abrir a tela do item pelo id que vem no payload (deep link pelo `scheme` do app). Notificação que só abre a home está errada.
6. **Desregistrar no logout** (`DELETE /notifications/devices/{id}/`), para o próximo usuário do aparelho não receber as notificações do anterior.
7. Quem decide quando notificar é o backend. O app não agenda notificação local nem calcula horário de lembrete.
8. Push só é testável em aparelho físico com development build. Se não foi testado assim, diga isso no relato.

## Checagem antes de terminar

Se `extra.eas.projectId` ou o plugin `expo-notifications` não estiverem no `app.json`, avise o usuário: o fluxo não funciona sem eles.
