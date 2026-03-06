CREATE TABLE `driver_progression` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`currentLevelId` int,
	`tenureMonths` int NOT NULL DEFAULT 0,
	`truckCheckPct` int NOT NULL DEFAULT 0,
	`attendancePct` int NOT NULL DEFAULT 0,
	`trainingCount` int NOT NULL DEFAULT 0,
	`warningCount` int NOT NULL DEFAULT 0,
	`commendationCount` int NOT NULL DEFAULT 0,
	`overallScore` int NOT NULL DEFAULT 0,
	`nextLevelId` int,
	`adminNotes` text,
	`lastCalculated` timestamp NOT NULL DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `driver_progression_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `progression_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`driverName` varchar(128) NOT NULL,
	`fromLevelId` int,
	`toLevelId` int NOT NULL,
	`reason` text,
	`changedBy` varchar(128),
	`metricsSnapshot` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `progression_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `progression_levels` (
	`id` int AUTO_INCREMENT NOT NULL,
	`levelNumber` int NOT NULL,
	`name` varchar(128) NOT NULL,
	`description` text,
	`color` varchar(16) NOT NULL DEFAULT '#6b7280',
	`icon` varchar(64) NOT NULL DEFAULT 'shield',
	`minTenureMonths` int NOT NULL DEFAULT 0,
	`minTruckCheckPct` int NOT NULL DEFAULT 0,
	`minAttendancePct` int NOT NULL DEFAULT 0,
	`minTrainingCount` int NOT NULL DEFAULT 0,
	`maxWarnings` int NOT NULL DEFAULT 99,
	`minCommendations` int NOT NULL DEFAULT 0,
	`suggestedRate` float,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `progression_levels_id` PRIMARY KEY(`id`)
);
