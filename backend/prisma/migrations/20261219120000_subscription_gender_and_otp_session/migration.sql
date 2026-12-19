ALTER TABLE `RegistrationPayment`
    DROP FOREIGN KEY `RegistrationPayment_pendingRegistrationId_fkey`;

RENAME TABLE `PendingCustomerRegistration` TO `RegistrationOtpSession`;

ALTER TABLE `RegistrationPayment`
    ADD CONSTRAINT `RegistrationPayment_pendingRegistrationId_fkey`
    FOREIGN KEY (`pendingRegistrationId`) REFERENCES `RegistrationOtpSession`(`id`)
    ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `Plan` ADD COLUMN `targetGenders` JSON NULL;

CREATE TABLE `SubscriptionSetting` (
    `id` VARCHAR(191) NOT NULL DEFAULT 'default',
    `required` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

INSERT INTO `SubscriptionSetting` (`id`, `required`, `updatedAt`)
VALUES ('default', false, CURRENT_TIMESTAMP(3))
ON DUPLICATE KEY UPDATE `required` = false, `updatedAt` = CURRENT_TIMESTAMP(3);
