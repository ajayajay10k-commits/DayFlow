ALTER TABLE `User` ADD COLUMN `workoutAdmin` BOOLEAN NOT NULL DEFAULT false;
CREATE TABLE `WorkoutCatalogItem` (
  `id` VARCHAR(191) NOT NULL, `kind` VARCHAR(191) NOT NULL,
  `sortOrder` INTEGER NOT NULL DEFAULT 0, `archived` BOOLEAN NOT NULL DEFAULT false,
  `data` JSON NOT NULL, `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`), INDEX `WorkoutCatalogItem_kind_archived_sortOrder_idx` (`kind`,`archived`,`sortOrder`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `WorkoutWorkspace` (
  `userId` VARCHAR(191) NOT NULL, `data` JSON NOT NULL, `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`userId`), CONSTRAINT `WorkoutWorkspace_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `WorkoutSession` (
  `id` VARCHAR(191) NOT NULL, `userId` VARCHAR(191) NOT NULL, `clientId` VARCHAR(191) NOT NULL,
  `programId` VARCHAR(191) NOT NULL, `name` VARCHAR(191) NOT NULL, `dayKey` VARCHAR(191) NOT NULL,
  `seconds` INTEGER NOT NULL, `exercisesCompleted` INTEGER NOT NULL, `calories` INTEGER NOT NULL,
  `challengeId` VARCHAR(191) NULL, `challengeDay` INTEGER NULL, `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`), UNIQUE INDEX `WorkoutSession_userId_clientId_key` (`userId`,`clientId`),
  UNIQUE INDEX `WorkoutSession_userId_challengeId_challengeDay_key` (`userId`,`challengeId`,`challengeDay`),
  INDEX `WorkoutSession_userId_dayKey_idx` (`userId`,`dayKey`),
  CONSTRAINT `WorkoutSession_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `WeightRecord` (
  `id` VARCHAR(191) NOT NULL, `userId` VARCHAR(191) NOT NULL, `dayKey` VARCHAR(191) NOT NULL,
  `kg` DOUBLE NOT NULL, `updatedAt` DATETIME(3) NOT NULL, PRIMARY KEY (`id`),
  UNIQUE INDEX `WeightRecord_userId_dayKey_key` (`userId`,`dayKey`),
  CONSTRAINT `WeightRecord_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
