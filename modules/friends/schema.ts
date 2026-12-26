import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const friends = sqliteTable(
	'friends',
	{
		id: text('id').primaryKey(),
		name: text('name').notNull(),
		url: text('url').notNull().unique(),
		avatarUrl: text('avatar_url'),
		description: text('description').notNull().default(''),
		groupName: text('group_name').notNull().default('Friends'),
		sortOrder: integer('sort_order').notNull().default(0),
		status: text('status', { enum: ['approved', 'pending', 'hidden'] })
			.notNull()
			.default('approved'),
		applicantEmail: text('applicant_email'),
		lastCheckedAt: integer('last_checked_at', { mode: 'timestamp_ms' }),
		lastCheckStatus: integer('last_check_status'),
		createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
		updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull()
	},
	(table) => [
		index('friends_status_group_sort_idx').on(
			table.status,
			table.groupName,
			table.sortOrder,
			table.createdAt
		)
	]
);

export type FriendRow = typeof friends.$inferSelect;
