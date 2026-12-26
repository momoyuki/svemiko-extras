import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
// Adjust import path to point at your Svemiko core `users` table definition.
import { users } from './schema';

export const moments = sqliteTable(
	'moments',
	{
		id: text('id').primaryKey(),
		authorId: text('author_id')
			.notNull()
			.references(() => users.id, { onDelete: 'cascade' }),
		contentMd: text('content_md').notNull(),
		contentHtml: text('content_html').notNull(),
		imagesJson: text('images_json').notNull().default('[]'),
		mood: text('mood'),
		location: text('location'),
		tagsJson: text('tags_json').notNull().default('[]'),
		pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
		status: text('status', { enum: ['published', 'draft'] })
			.notNull()
			.default('published'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [
		index('moments_status_pinned_created_idx').on(table.status, table.pinned, table.createdAt)
	]
);

export type MomentRow = typeof moments.$inferSelect;
