BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130120431_AddExpenseCategory'
)
BEGIN
    ALTER TABLE [ExpenseItems] ADD [Category] int NOT NULL DEFAULT 4;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261130120431_AddExpenseCategory'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261130120431_AddExpenseCategory', N'10.0.14');
END;

COMMIT;
GO

BEGIN TRANSACTION;
IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    ALTER TABLE [ExpenseItems] ADD [TravelActivityId] int NULL;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    CREATE TABLE [TravelActivities] (
        [Id] int NOT NULL IDENTITY,
        [TravelRequestId] int NOT NULL,
        [Title] nvarchar(150) NOT NULL,
        [Description] nvarchar(500) NULL,
        [Location] nvarchar(250) NOT NULL,
        [StartDateTime] datetime2 NOT NULL,
        [EndDateTime] datetime2 NOT NULL,
        [CreatedAtUtc] datetime2 NOT NULL DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT [PK_TravelActivities] PRIMARY KEY ([Id]),
        CONSTRAINT [FK_TravelActivities_TravelRequests_TravelRequestId] FOREIGN KEY ([TravelRequestId]) REFERENCES [TravelRequests] ([Id]) ON DELETE NO ACTION
    );
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    EXEC(N'CREATE UNIQUE INDEX [IX_ExpenseItems_TravelActivityId] ON [ExpenseItems] ([TravelActivityId]) WHERE [TravelActivityId] IS NOT NULL');
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    CREATE INDEX [IX_TravelActivities_TravelRequestId] ON [TravelActivities] ([TravelRequestId]);
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    ALTER TABLE [ExpenseItems] ADD CONSTRAINT [FK_ExpenseItems_TravelActivities_TravelActivityId] FOREIGN KEY ([TravelActivityId]) REFERENCES [TravelActivities] ([Id]) ON DELETE NO ACTION;
END;

IF NOT EXISTS (
    SELECT * FROM [__EFMigrationsHistory]
    WHERE [MigrationId] = N'20261201085241_AddTravelActivities'
)
BEGIN
    INSERT INTO [__EFMigrationsHistory] ([MigrationId], [ProductVersion])
    VALUES (N'20261201085241_AddTravelActivities', N'10.0.14');
END;

COMMIT;
GO

