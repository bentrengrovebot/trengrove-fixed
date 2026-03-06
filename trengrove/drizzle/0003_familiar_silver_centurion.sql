CREATE TABLE `geofence_zones` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`lat` float NOT NULL,
	`lng` float NOT NULL,
	`radiusMetres` int NOT NULL DEFAULT 200,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `geofence_zones_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockInLat` float;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockInLng` float;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockOutLat` float;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockOutLng` float;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockInZoneId` int;--> statement-breakpoint
ALTER TABLE `shifts` ADD `clockOutZoneId` int;