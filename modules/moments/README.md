# Moments Module

Short-form micro-blog timeline (`/moments`, `/admin/moments`) with Markdown, images, mood, location, tags, and pinning.

## Re-installing into Svemiko Core

1. Apply [`migrations/0001_moments.sql`](../../migrations/0001_moments.sql) to D1 and add [`schema.ts`](./schema.ts) to `src/lib/server/db/schema.ts`.
2. Copy `repository.ts` → `src/lib/server/repositories/moments.ts` (and `repository.test.ts` → `moments.test.ts`).
3. Copy `routes/moments/*` → `src/routes/moments/` and `routes/admin/moments/*` → `src/routes/admin/moments/`.
4. Re-add `momentsEnabled` to `SiteSettings`, header/footer/admin navigation, `cache.ts` (`/moments`), and `sitemap.xml/+server.ts` (`includeMoments: true`).
5. Optionally paste [`mcp-tools.ts`](./mcp-tools.ts) into `src/lib/server/mcp.ts`.
