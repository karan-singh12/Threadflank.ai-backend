## What and why

<!-- One or two sentences. Link the issue or task if there is one. -->

## Checklist

- [ ] `npx tsc --noEmit`, `npm run lint` and `npm test` pass locally
- [ ] Schema changed? A migration is added and follows expand/contract ([docs/database-migrations.md](../docs/database-migrations.md))
- [ ] New env variable? Added to `.env.example`, and to the production `.env` before merging
- [ ] No secrets, `.env` files or debug logs in the diff
