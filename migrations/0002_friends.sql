CREATE TABLE IF NOT EXISTS `friends` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`avatar_url` text,
	`description` text DEFAULT '' NOT NULL,
	`group_name` text DEFAULT 'Friends' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'approved' NOT NULL,
	`applicant_email` text,
	`last_checked_at` integer,
	`last_check_status` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS `friends_url_unique` ON `friends` (`url`);--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `friends_status_group_sort_idx` ON `friends` (`status`,`group_name`,`sort_order`,`created_at`);
