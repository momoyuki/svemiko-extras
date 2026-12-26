# svemiko-extras

Optional add-on modules extracted from [**Svemiko**](https://github.com/momoyuki/svemiko) to keep the core blog ultra-lean, fast, and economical on **Cloudflare Workers Free Tier** (fewer D1 tables, fewer routes, smaller Worker bundle, fewer edge-cache purge keys, and zero unused runtime code).

> โมดูลเสริมที่แยกออกจาก **Svemiko** เพื่อให้ core เล็ก เร็ว และประหยัดโควต้า **Cloudflare Workers Free Tier** มากที่สุด โดยยังสามารถหยิบโมดูลที่ต้องการกลับไปติดตั้งเพิ่มได้ตลอดเวลา

## Included Modules

| Module | Routes | D1 Table | MCP Tools | Migration |
| --- | --- | --- | --- | --- |
| [`modules/moments`](./modules/moments) | `/moments`, `/admin/moments` | `moments` | `list_moments`, `create_moment`, `delete_moment` | [`migrations/0001_moments.sql`](./migrations/0001_moments.sql) |
| [`modules/friends`](./modules/friends) | `/friends`, `/admin/friends` | `friends` | `list_friends` | [`migrations/0002_friends.sql`](./migrations/0002_friends.sql) |
| [`modules/pages`](./modules/pages) | `/[slug]`, `/admin/pages/**` | `pages` | `list_pages`, `create_page` | [`migrations/0003_pages.sql`](./migrations/0003_pages.sql) |
| [`modules/webhooks`](./modules/webhooks) | — (helper) | — | — | — |
| [`modules/shared`](./modules/shared) | — (SSRF guard `net.ts`) | — | — | — |

## Notes

- All extracted repositories and routes preserve their original unit tests (`repository.test.ts`, `webhook.test.ts`, `net.test.ts`).
- `Svemiko` core keeps `'moments'` and `'friends'` in `RESERVED_ROOT_SLUGS` so post slugs will never collide if you re-enable these modules later.
- `Svemiko` core keeps optional `customPages`, `includeMoments`, and `includeFriends` props in `buildSitemapXml` (`src/lib/server/feeds.ts`) for clean plug-in compatibility.
- Each module directory contains a `README.md` with step-by-step instructions to re-integrate it into Svemiko core.

## License

MIT (see [`LICENSE`](./LICENSE)).
