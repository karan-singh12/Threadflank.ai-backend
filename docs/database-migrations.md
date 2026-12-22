# Database migrations

The schema lives in `prisma/schema.prisma`, and every change to it ships as a migration in `prisma/migrations/`. Production only ever runs `prisma migrate deploy`. Never run `prisma db push` against production.

`0_init` is the baseline: the whole schema as it stood on 22 Dec 2026, when the project moved from `db push` to migrations.

## Changing the schema

1. Edit `prisma/schema.prisma`.
2. Against your **local** database, run:
   ```bash
   npm run db:migrate -- --name <short_change_name>
   ```
   This writes `prisma/migrations/<timestamp>_<name>/migration.sql` and applies it locally.
3. Read the generated SQL. Check that it does what you expect and nothing else.
4. Commit the migration folder together with the schema change.

`npm run db:reset` wipes and rebuilds your local database. It is for local use only.

## Production

The deploy script (`deploy/deploy.sh`) runs `npx prisma migrate deploy` with the new image before the new container starts. A rollback never runs migrations: it starts the older image against the current schema.

## Expand/contract: keep rollback safe

The image being rolled back to must still work against the newer schema. So:

- **Add** columns as nullable or with a default. Add tables freely.
- **Never rename** a column in one step. Add the new column, write to both, backfill, switch reads, and drop the old one in a later release.
- **Remove** a column or table only in a release after no running or recent version reads it.
- **Don't change** a column's type in place. Add a new column and migrate the data.

If a change can't follow these rules, note it in the PR, and treat the deploy as one you can't roll back past.

## Moving an existing database onto migrations

A database built with `db push` already has the `0_init` tables. Mark the baseline as applied instead of running it:

```bash
# from Backend/, with DATABASE_URL / DIRECT_URL pointing at that database
npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma --script   # should print nothing
npx prisma migrate resolve --applied 0_init
```

If the diff prints SQL, the database and the schema differ: apply the missing changes first (or stop and find out why), then mark the baseline.
