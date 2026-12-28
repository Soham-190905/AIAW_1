-- Rules that Prisma can't express in schema.prisma.
BEGIN TRY

BEGIN TRAN;

ALTER TABLE [dbo].[users] ADD CONSTRAINT [users_role_check]
    CHECK ([role] IN (N'PARTICIPANT', N'ORGANIZER'));

ALTER TABLE [dbo].[events] ADD CONSTRAINT [events_category_check]
    CHECK ([category] IN (N'CONFERENCE', N'WORKSHOP', N'MEETUP', N'WEBINAR', N'HACKATHON', N'SEMINAR', N'SOCIAL', N'OTHER'));

ALTER TABLE [dbo].[events] ADD CONSTRAINT [events_capacity_check]
    CHECK ([capacity] BETWEEN 1 AND 100000);

ALTER TABLE [dbo].[events] ADD CONSTRAINT [events_end_after_start_check]
    CHECK ([end_at] > [start_at]);

ALTER TABLE [dbo].[events] ADD CONSTRAINT [events_active_count_check]
    CHECK ([active_count] >= 0 AND [active_count] <= [capacity]);

ALTER TABLE [dbo].[registrations] ADD CONSTRAINT [registrations_status_check]
    CHECK ([status] IN (N'ACTIVE', N'CANCELLED'));

ALTER TABLE [dbo].[registrations] ADD CONSTRAINT [registrations_cancelled_at_check]
    CHECK (([status] = N'CANCELLED' AND [cancelled_at] IS NOT NULL)
        OR ([status] <> N'CANCELLED' AND [cancelled_at] IS NULL));

ALTER TABLE [dbo].[registrations] ADD CONSTRAINT [registrations_consent_check]
    CHECK ([consent_accepted] = 1);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
