BEGIN TRY

BEGIN TRAN;

-- CreateSchema
IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = N'dbo') EXEC sp_executesql N'CREATE SCHEMA [dbo];';

-- CreateTable
CREATE TABLE [dbo].[users] (
    [id] NCHAR(36) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [email] NVARCHAR(255) NOT NULL,
    [password_hash] NVARCHAR(255) NOT NULL,
    [role] NVARCHAR(32) NOT NULL,
    [phone] NVARCHAR(20),
    [organization] NVARCHAR(150),
    [designation] NVARCHAR(100),
    [created_at] DATETIME2 NOT NULL CONSTRAINT [users_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    [updated_at] DATETIME2 NOT NULL,
    CONSTRAINT [users_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [users_email_key] UNIQUE NONCLUSTERED ([email])
);

-- CreateTable
CREATE TABLE [dbo].[events] (
    [id] NCHAR(36) NOT NULL,
    [organizer_id] NCHAR(36) NOT NULL,
    [name] NVARCHAR(100) NOT NULL,
    [description] NVARCHAR(max) NOT NULL,
    [category] NVARCHAR(32) NOT NULL,
    [venue] NVARCHAR(200) NOT NULL,
    [start_at] DATETIME2 NOT NULL,
    [end_at] DATETIME2 NOT NULL,
    [capacity] INT NOT NULL,
    [active_count] INT NOT NULL CONSTRAINT [events_active_count_df] DEFAULT 0,
    [cancelled_at] DATETIME2,
    [cancellation_reason] NVARCHAR(300),
    [created_at] DATETIME2 NOT NULL CONSTRAINT [events_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    [updated_at] DATETIME2 NOT NULL,
    CONSTRAINT [events_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[registrations] (
    [id] NCHAR(36) NOT NULL,
    [event_id] NCHAR(36) NOT NULL,
    [user_id] NCHAR(36) NOT NULL,
    [status] NVARCHAR(32) NOT NULL,
    [full_name] NVARCHAR(100) NOT NULL,
    [email] NVARCHAR(255) NOT NULL,
    [phone] NVARCHAR(20) NOT NULL,
    [organization] NVARCHAR(150) NOT NULL,
    [designation] NVARCHAR(100) NOT NULL,
    [consent_accepted] BIT NOT NULL,
    [registered_at] DATETIME2 NOT NULL,
    [cancelled_at] DATETIME2,
    [created_at] DATETIME2 NOT NULL CONSTRAINT [registrations_created_at_df] DEFAULT CURRENT_TIMESTAMP,
    [updated_at] DATETIME2 NOT NULL,
    CONSTRAINT [registrations_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [registrations_event_id_user_id_key] UNIQUE NONCLUSTERED ([event_id],[user_id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [events_organizer_id_start_at_idx] ON [dbo].[events]([organizer_id], [start_at]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [events_start_at_end_at_idx] ON [dbo].[events]([start_at], [end_at]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [registrations_event_id_status_registered_at_idx] ON [dbo].[registrations]([event_id], [status], [registered_at]);

-- AddForeignKey
ALTER TABLE [dbo].[events] ADD CONSTRAINT [events_organizer_id_fkey] FOREIGN KEY ([organizer_id]) REFERENCES [dbo].[users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[registrations] ADD CONSTRAINT [registrations_event_id_fkey] FOREIGN KEY ([event_id]) REFERENCES [dbo].[events]([id]) ON DELETE CASCADE ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[registrations] ADD CONSTRAINT [registrations_user_id_fkey] FOREIGN KEY ([user_id]) REFERENCES [dbo].[users]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
