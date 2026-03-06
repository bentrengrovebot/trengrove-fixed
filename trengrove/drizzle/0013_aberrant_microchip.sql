CREATE TABLE `handover_delegations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`handoverId` int NOT NULL,
	`roleTaskId` int NOT NULL,
	`delegationTaskTitle` varchar(256) NOT NULL,
	`delegateDriverId` int,
	`delegateName` varchar(128),
	`delegationStatus` enum('unassigned','assigned','accepted','completed') NOT NULL DEFAULT 'unassigned',
	`delegationNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `handover_delegations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `handovers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`handoverStaffName` varchar(128) NOT NULL,
	`timeOffRequestId` int,
	`leaveStart` varchar(10) NOT NULL,
	`leaveEnd` varchar(10) NOT NULL,
	`handoverStatus` enum('pending','partial','complete') NOT NULL DEFAULT 'pending',
	`handoverNotes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `handovers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `role_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roleId` int NOT NULL,
	`driverId` int NOT NULL,
	`staffName` varchar(128) NOT NULL,
	`isPrimary` int NOT NULL DEFAULT 1,
	`assignmentStartDate` varchar(10),
	`assignmentEndDate` varchar(10),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `role_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `role_tasks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roleId` int NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`taskFrequency` enum('daily','weekly','fortnightly','monthly','as_needed') NOT NULL DEFAULT 'weekly',
	`dayOfWeek` int,
	`dayOfMonth` int,
	`taskPriority` enum('critical','high','medium','low') NOT NULL DEFAULT 'medium',
	`isActive` int NOT NULL DEFAULT 1,
	`taskSortOrder` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `role_tasks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`department` varchar(128),
	`accountabilities` json,
	`sortOrder` int NOT NULL DEFAULT 0,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `roles_id` PRIMARY KEY(`id`)
);
