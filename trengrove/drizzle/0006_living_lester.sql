CREATE TABLE `assets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`assetCategory` enum('uniform','equipment','gate_remote','phone_backplate','tools','safety_gear','keys','other') NOT NULL,
	`itemName` varchar(128) NOT NULL,
	`quantity` int NOT NULL DEFAULT 1,
	`size` varchar(32),
	`issueDate` varchar(10) NOT NULL,
	`issuedBy` varchar(128),
	`conditionAtIssue` enum('new','good','fair','worn') NOT NULL DEFAULT 'new',
	`returned` int NOT NULL DEFAULT 0,
	`returnDate` varchar(10),
	`conditionAtReturn` enum('new','good','fair','worn','damaged'),
	`identifier` varchar(128),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `assets_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `fuel_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`truckId` int NOT NULL,
	`fuelDate` varchar(10) NOT NULL,
	`litres` float NOT NULL,
	`costPerLitre` float NOT NULL,
	`totalCost` float NOT NULL,
	`odometerAtFill` int,
	`vendor` varchar(256),
	`receiptUrl` text,
	`notes` text,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `fuel_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incidents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(256) NOT NULL,
	`description` text,
	`incidentDate` varchar(10) NOT NULL,
	`incidentType` enum('property_damage','freight_damage','vehicle_incident','customer_complaint','safety','other') NOT NULL,
	`severity` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`incidentStatus` enum('open','under_review','resolved','closed') NOT NULL DEFAULT 'open',
	`driverId` int,
	`truckId` int,
	`customerName` varchar(256),
	`location` text,
	`actionTaken` text,
	`resolutionNotes` text,
	`estimatedCost` float,
	`photoUrls` json,
	`createdBy` int,
	`resolvedBy` int,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `incidents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `maintenance_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`truckId` int NOT NULL,
	`maintenanceDate` varchar(10) NOT NULL,
	`maintenanceType` enum('scheduled_service','repair','tyres','wof_cof','electrical','body_work','other') NOT NULL,
	`description` text,
	`vendor` varchar(256),
	`invoiceNumber` varchar(64),
	`cost` float NOT NULL DEFAULT 0,
	`odometerAtService` int,
	`invoiceFileUrl` text,
	`notes` text,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `maintenance_records_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `performance_entries` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(256) NOT NULL,
	`notes` text,
	`entryDate` varchar(10) NOT NULL,
	`driverId` int NOT NULL,
	`perfCategory` enum('communication','freight_handling','punctuality','procedure_compliance','vehicle_care','customer_service','safety','other') NOT NULL,
	`entryType` enum('positive','negative','neutral') NOT NULL DEFAULT 'negative',
	`perfSeverity` enum('minor','moderate','serious') NOT NULL DEFAULT 'moderate',
	`actionTaken` text,
	`followUpRequired` int NOT NULL DEFAULT 0,
	`followUpCompleted` int NOT NULL DEFAULT 0,
	`followUpNotes` text,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `performance_entries_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `truck_checks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`truckId` int NOT NULL,
	`checkDate` varchar(10) NOT NULL,
	`checkType` enum('pre_trip','post_trip','weekly') NOT NULL DEFAULT 'pre_trip',
	`overallCheckStatus` enum('pass','fail','issues_noted') NOT NULL DEFAULT 'pass',
	`odometer` int,
	`checkItems` json,
	`notes` text,
	`photoUrls` json,
	`reviewed` int NOT NULL DEFAULT 0,
	`reviewNotes` text,
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `truck_checks_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `trucks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`registration` varchar(32) NOT NULL,
	`name` varchar(128),
	`make` varchar(64),
	`model` varchar(64),
	`year` int,
	`cofDueDate` varchar(10),
	`regoDueDate` varchar(10),
	`rucDueDate` varchar(10),
	`odometer` int,
	`truckStatus` enum('active','maintenance','decommissioned') NOT NULL DEFAULT 'active',
	`notes` text,
	`photoUrl` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `trucks_id` PRIMARY KEY(`id`),
	CONSTRAINT `trucks_registration_unique` UNIQUE(`registration`)
);
