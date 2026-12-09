# Rollback Guide

Rollback has three independent layers, safest first. **Never** use
`prisma migrate reset`, `DROP DATABASE/TABLE`, or a `--clean` restore against
production.

## 1. Application rollback (Vercel) — preferred

1. Vercel Dashboard → Deployments → locate the last known-good deployment →
   **Promote to Production** (instant, no rebuild), *or* redeploy the previous
   commit: `git revert <bad-sha>` → push `main` → Vercel auto-deploys.
2. Verify `GET /api/health` → 200 and the homepage catalogue loads.
3. Note: app rollback does **not** undo database writes made by the bad
   version. If the bad code wrote corrupt data, continue to §2.

## 2. Database rollback

Databases are cut over by environment variables, so rollback = repoint + (only
if new data must be discarded) restore:

- **Schema:** the single `init` migration is additive; rolling the app back
  does not require schema rollback. Do not hand-edit `_prisma_migrations`.
- **Data:** point `DATABASE_URL`/`DIRECT_URL` back to the previous database
  (e.g. the local/source Supabase instance kept intact during cutover) in the
  Vercel dashboard and redeploy/promote. Per `SUPABASE_MIGRATION.md`, keep the
  source database untouched until the new one is verified.
- **Point-in-time restore (last resort):** restore the pre-cutover custom-format
  dump into a *new* database (never over production in place):
  `pg_restore --host <new-db-host> --dbname postgres --no-owner -d <name> shopverse-source-<stamp>.dump`
  then repoint env vars after verifying counts (`SUPABASE_MIGRATION.md` §2).
  Writes accepted by the bad deployment after cutover will diverge — decide
  explicitly whether to replay or discard them.

## 3. Git rollback

- Revert, don't rewrite: `git revert <sha>` on `main`; never force-push.
- This repo's deployment-relevant commits: `bf0a6ce` (DB error-handling +
  production prep), `b2ee20f` (Supabase JS integration), `5d753af` (platform).

## After any rollback

Re-run: `GET /api/health`, homepage catalogue check, login, one cart add, and
the 401/403 spot-checks in `PRODUCTION_CHECKLIST.md` before announcing recovery.
