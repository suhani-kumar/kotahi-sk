CREATE TABLE `co_authors` (
	`id` integer PRIMARY KEY NOT NULL,
	`submission_id` integer NOT NULL,
	`first_name` text,
	`last_name` text,
	`email` text,
	`affiliation` text,
	FOREIGN KEY (`submission_id`) REFERENCES `submissions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `co_authors_submission_id_email_unique` ON `co_authors` (`submission_id`,`email`);--> statement-breakpoint
CREATE TABLE `profile` (
	`id` integer PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`role` text NOT NULL,
	CONSTRAINT "profile_single_row" CHECK("profile"."id" = 1)
);
--> statement-breakpoint
CREATE TABLE `research_object_types` (
	`code` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`sort_order` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `research_object_types_label_unique` ON `research_object_types` (`label`);--> statement-breakpoint
CREATE TABLE `submission_statuses` (
	`code` text PRIMARY KEY NOT NULL,
	`label` text NOT NULL,
	`sort_order` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `submission_statuses_label_unique` ON `submission_statuses` (`label`);--> statement-breakpoint
CREATE TABLE `submissions` (
	`id` integer PRIMARY KEY NOT NULL,
	`type_code` text,
	`title` text,
	`doi_suffix` text,
	`abstract` text,
	`status_code` text DEFAULT 'UNSUBMITTED' NOT NULL,
	`version` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`type_code`) REFERENCES `research_object_types`(`code`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`status_code`) REFERENCES `submission_statuses`(`code`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "submissions_doi_suffix_not_empty" CHECK("submissions"."doi_suffix" <> '')
);
--> statement-breakpoint
CREATE UNIQUE INDEX `submissions_doi_suffix_unique` ON `submissions` (`doi_suffix`);