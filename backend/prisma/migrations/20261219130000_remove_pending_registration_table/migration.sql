ALTER TABLE `RegistrationPayment`
    DROP FOREIGN KEY `RegistrationPayment_pendingRegistrationId_fkey`;

DROP TABLE IF EXISTS `RegistrationOtpSession`;
DROP TABLE IF EXISTS `PendingCustomerRegistration`;

ALTER TABLE `RegistrationPayment`
    MODIFY `pendingRegistrationId` VARCHAR(191) NULL;
