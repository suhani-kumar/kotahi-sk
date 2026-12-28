INSERT INTO `submission_statuses` (`code`, `label`, `sort_order`) VALUES
	('UNSUBMITTED', 'Unsubmitted', 1),
	('SUBMITTED', 'Submitted', 2),
	('UNDER_REVIEW', 'Under Review', 3),
	('REVISE', 'Revise', 4),
	('PUBLISHED', 'Published', 5);
--> statement-breakpoint
INSERT INTO `research_object_types` (`code`, `label`, `sort_order`) VALUES
	('SOFTWARE', 'Software', 1),
	('DATASET', 'Dataset', 2),
	('ARTICLE', 'Article', 3),
	('PREPRINT', 'Preprint', 4);
--> statement-breakpoint
INSERT INTO `profile` (`id`, `name`, `role`) VALUES (1, 'Max Bacon', 'Author');
