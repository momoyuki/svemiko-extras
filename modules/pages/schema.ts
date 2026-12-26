import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
// Adjust import path to point at your Svemiko core `users` table definition.
import { users } from './schema';

export const pages = sqliteTable(
	'pages',
	{
		id: text('id').primaryKey(),
		slug: text('slug').notNull().unique(),
		title: text('title').notNull(),
		summary: text('summary').notNull().default(''),
		contentMd: text('content_md').notNull(),
		contentHtml: text('content_html').notNull(),
		tocJson: text('toc_json').notNull().default('[]'),
		status: text('status', { enum: ['draft', 'published'] })
			.notNull()
			.default('draft'),
		showInNav: integer('show_in_nav', { mode: 'boolean' }).notNull().default(false),
		navOrder: integer('nav_order').notNull().default(0),
		authorId: text('author_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [index('pages_status_nav_order_idx').on(table.status, table.showInNav, table.navOrder)]
);

export type PageRow = typeof pages.$inferSelect;
