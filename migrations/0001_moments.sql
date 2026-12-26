CREATE TABLE IF NOT EXISTS `moments` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`content_md` text NOT NULL,
	`content_html` text NOT NULL,
	`images_json` text DEFAULT '[]' NOT NULL,
	`mood` text,
	`location` text,
	`tags_json` text DEFAULT '[]' NOT NULL,
	`pinned` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'published' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS `moments_status_pinned_created_idx` ON `moments` (`status`,`pinned`,`created_at`);
