CREATE TABLE `geofence_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`zoneId` int NOT NULL,
	`geoEventType` enum('enter','exit') NOT NULL,
	`lat` float NOT NULL,
	`lng` float NOT NULL,
	`eventTimestamp` bigint NOT NULL,
	`processed` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `geofence_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shift_notes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`shiftId` int NOT NULL,
	`driverId` int NOT NULL,
	`content` text NOT NULL,
	`noteTag` enum('general','waiting_time','traffic_delay','vehicle_issue','customer_issue','loading_delay','weather','other') NOT NULL DEFAULT 'general',
	`noteTimestamp` bigint NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `shift_notes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockInMethod` enum('manual','auto_geofence') DEFAULT 'manual' NOT NULL;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockOutMethod` enum('manual','auto_geofence','auto_cutoff');--> statement-breakpoint
ALTER TABLE `shifts` ADD `parentShiftId` int;--> statement-breakpoint
ALTER TABLE `shifts` ADD `isSegment` int DEFAULT 0 NOT NULL;