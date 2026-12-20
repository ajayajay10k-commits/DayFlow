ALTER TABLE `SubHabit` ADD COLUMN `schedule` VARCHAR(191) NOT NULL DEFAULT 'Daily',
    ADD COLUMN `scheduleDays` VARCHAR(191) NOT NULL DEFAULT '[]';

UPDATE `SubHabit` SET `schedule` = 'Custom' WHERE `customDate` IS NOT NULL;
