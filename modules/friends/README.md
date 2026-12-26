# Friends Module

Blogroll directory (`/friends`, `/admin/friends`) with groups, visitor applications, and SSRF-guarded link health checks.

## Re-installing into Svemiko Core

1. Copy [`../shared/net.ts`](../shared/net.ts) → `src/lib/server/net.ts` (and `net.test.ts`).
2. Apply [`migrations/0002_friends.sql`](../../migrations/0002_friends.sql) to D1 and add [`schema.ts`](./schema.ts) to `src/lib/server/db/schema.ts`.
3. Copy `repository.ts` → `src/lib/server/repositories/friends.ts` (and `repository.test.ts` → `friends.test.ts`).
4. Copy `routes/friends/*` → `src/routes/friends/` and `routes/admin/friends/*` → `src/routes/admin/friends/`.
5. Re-add `friendsEnabled` / `friendsAllowApply` to `SiteSettings`, navigation, pending badge in `admin/+layout.server.ts`, `cache.ts` (`/friends`), and `sitemap.xml/+server.ts` (`includeFriends: true`).
6. Optionally paste [`mcp-tools.ts`](./mcp-tools.ts) into `src/lib/server/mcp.ts` and install [`../webhooks`](../webhooks) for application alerts.
