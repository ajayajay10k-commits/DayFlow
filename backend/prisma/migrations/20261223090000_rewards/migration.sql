CREATE TABLE `RewardAccount` (
  `userId` VARCHAR(191) NOT NULL,
  `referralCode` VARCHAR(191) NOT NULL,
  `referredById` VARCHAR(191) NULL,
  `enrolledOn` DATE NOT NULL,
  `equipped` JSON NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `RewardAccount_referralCode_key` (`referralCode`),
  INDEX `RewardAccount_referredById_idx` (`referredById`),
  PRIMARY KEY (`userId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `RewardEntry` (
  `id` VARCHAR(191) NOT NULL,
  `userId` VARCHAR(191) NOT NULL,
  `key` VARCHAR(191) NOT NULL,
  `amount` INTEGER NOT NULL,
  `label` VARCHAR(191) NOT NULL,
  `kind` VARCHAR(191) NOT NULL,
  `itemId` VARCHAR(191) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `RewardEntry_userId_key_key` (`userId`, `key`),
  INDEX `RewardEntry_userId_createdAt_idx` (`userId`, `createdAt`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `RewardAccount` ADD CONSTRAINT `RewardAccount_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `RewardEntry` ADD CONSTRAINT `RewardEntry_userId_fkey`
  FOREIGN KEY (`userId`) REFERENCES `RewardAccount`(`userId`) ON DELETE CASCADE ON UPDATE CASCADE;
