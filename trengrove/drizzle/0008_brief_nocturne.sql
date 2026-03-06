CREATE TABLE `email_drafts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`threadId` int NOT NULL,
	`mailboxId` int NOT NULL,
	`bodyHtml` text,
	`bodyText` text NOT NULL,
	`confidence` int,
	`replyType` enum('standard','quote','acknowledgment','escalation') DEFAULT 'standard',
	`status` enum('pending','accepted','edited','rejected') NOT NULL DEFAULT 'pending',
	`editedBody` text,
	`reviewedBy` int,
	`reviewedAt` bigint,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `email_drafts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `email_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`threadId` int NOT NULL,
	`mailboxId` int NOT NULL,
	`direction` enum('inbound','outbound') NOT NULL,
	`fromName` varchar(255),
	`fromEmail` varchar(320) NOT NULL,
	`toEmails` text,
	`ccEmails` text,
	`subject` varchar(500),
	`bodyHtml` text,
	`bodyText` text,
	`attachments` json,
	`sentAt` bigint NOT NULL,
	`externalId` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `email_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `email_threads` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mailboxId` int NOT NULL,
	`subject` varchar(500) NOT NULL,
	`category` enum('quote_request','customer_inquiry','delivery_issue','invoice','supplier','internal','complaint','other') DEFAULT 'other',
	`priority` enum('urgent','high','normal','low') DEFAULT 'normal',
	`status` enum('unread','read','replied','archived','starred') NOT NULL DEFAULT 'unread',
	`isStarred` int NOT NULL DEFAULT 0,
	`lastMessageAt` bigint NOT NULL,
	`participants` json,
	`aiSummary` text,
	`aiSuggestedAction` text,
	`linkedDriverId` int,
	`linkedTruckId` int,
	`linkedCustomer` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `email_threads_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `mailboxes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`displayName` varchar(255) NOT NULL,
	`accessLevel` enum('all_management','owner_only') NOT NULL DEFAULT 'all_management',
	`allowedUserIds` text,
	`isActive` int NOT NULL DEFAULT 1,
	`tenantId` varchar(255),
	`clientId` varchar(255),
	`lastSyncAt` bigint,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `mailboxes_id` PRIMARY KEY(`id`),
	CONSTRAINT `mailboxes_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `reply_patterns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`mailboxId` int NOT NULL,
	`category` varchar(100) NOT NULL,
	`triggerPhrases` json,
	`replyTemplate` text NOT NULL,
	`tone` enum('formal','friendly','brief','detailed') DEFAULT 'formal',
	`usageCount` int NOT NULL DEFAULT 0,
	`lastUsedAt` bigint,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reply_patterns_id` PRIMARY KEY(`id`)
);
