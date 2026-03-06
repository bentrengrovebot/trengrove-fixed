CREATE TABLE `drivers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(128) NOT NULL,
	`pin` varchar(4) NOT NULL,
	`phone` varchar(32),
	`email` varchar(320),
	`hiTrakName` varchar(128),
	`defaultVehicle` varchar(32),
	`employmentType` enum('full-time','part-time','casual') NOT NULL DEFAULT 'full-time',
	`hourlyRate` float DEFAULT 28.5,
	`isActive` int NOT NULL DEFAULT 1,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `drivers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `shifts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`clockIn` bigint NOT NULL,
	`clockOut` bigint,
	`breakMinutes` int DEFAULT 0,
	`vehicle` varchar(32),
	`notes` text,
	`status` enum('active','completed','edited') NOT NULL DEFAULT 'active',
	`totalHours` float,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `shifts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `time_off_requests` (
	`id` int AUTO_INCREMENT NOT NULL,
	`driverId` int NOT NULL,
	`leaveType` enum('annual','sick','personal','unpaid','other') NOT NULL,
	`startDate` varchar(10) NOT NULL,
	`endDate` varchar(10) NOT NULL,
	`reason` text,
	`requestStatus` enum('pending','approved','declined') NOT NULL DEFAULT 'pending',
	`adminNotes` text,
	`reviewedBy` int,
	`reviewedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `time_off_requests_id` PRIMARY KEY(`id`)
);
