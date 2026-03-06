CREATE TABLE `daily_rosters` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rosterDate` varchar(10) NOT NULL,
	`notes` text,
	`createdBy` varchar(128),
	`rosterStatus` enum('draft','published') NOT NULL DEFAULT 'draft',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `daily_rosters_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `roster_assignments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`rosterId` int NOT NULL,
	`driverId` int NOT NULL,
	`driverName` varchar(128) NOT NULL,
	`offsiderId` int,
	`offsiderName` varchar(128),
	`department` varchar(256),
	`truckId` int,
	`truckRego` varchar(32),
	`usedTruckRego` varchar(32),
	`threeSeaterTruckRego` varchar(32),
	`sortOrder` int NOT NULL DEFAULT 0,
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `roster_assignments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `truck_day_status` (
	`id` int AUTO_INCREMENT NOT NULL,
	`statusDate` varchar(10) NOT NULL,
	`truckId` int NOT NULL,
	`truckRego` varchar(32) NOT NULL,
	`isOffRoad` int NOT NULL DEFAULT 0,
	`reason` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `truck_day_status_id` PRIMARY KEY(`id`)
);
