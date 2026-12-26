# Webhooks Module

SSRF-guarded outbound notification helper (`sendWebhookNotification` + `runInBackground`) supporting Discord, Slack, and generic JSON payloads.

## Re-installing into Svemiko Core

1. Copy [`../shared/net.ts`](../shared/net.ts) → `src/lib/server/net.ts` (and `net.test.ts`).
2. Copy `webhook.ts` → `src/lib/server/webhook.ts` (and `webhook.test.ts`).
3. Add settings keys (`webhook_url`, `webhook_on_comment`, `webhook_on_guestbook`, `webhook_on_friend_apply`) to `src/lib/server/repositories/settings.ts` and validate `webhookUrl` with `isBlockedRemoteHost` (https:// public hosts only).
4. Trigger `runInBackground(sendWebhookNotification(...))` after:
   - Comment creation in `src/lib/server/post-page.ts`
   - Guestbook submission in `src/routes/guestbook/+page.server.ts`
   - Friend link application in `modules/friends/routes/friends/+page.server.ts`
