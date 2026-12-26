# Custom Pages Module

Standalone Markdown pages served at `/[slug]` with admin CRUD (`/admin/pages`, `/admin/pages/new`, `/admin/pages/[id]/edit`) and optional header/footer navigation links.

## Re-installing into Svemiko Core

1. Apply [`migrations/0003_pages.sql`](../../migrations/0003_pages.sql) to D1 and add [`schema.ts`](./schema.ts) to `src/lib/server/db/schema.ts`.
2. Copy `repository.ts` → `src/lib/server/repositories/pages.ts` (and `repository.test.ts` → `pages.test.ts`).
3. Copy `routes/admin/pages/**` → `src/routes/admin/pages/`.
4. Merge the custom-page lookup branch from `routes/[slug]/+page.server.ts` and `+page.svelte` back into Svemiko's root `[slug]` route.
5. Re-add `pagesEnabled` to `SiteSettings`, `listNavPages` in `+layout.server.ts`, and `listPublishedPagesForSitemap` in `sitemap.xml/+server.ts`.
6. Optionally paste [`mcp-tools.ts`](./mcp-tools.ts) into `src/lib/server/mcp.ts`.
