# Supabase PostgreSQL Migration Plan

**Status: MIGRATED & VERIFIED (2026-12-10).** Prisma schema was applied with
`migrate deploy` and the full source data restored **data-only** (explicit
dependency-ordered table restores; `_prisma_migrations` excluded). Destination
counts match the source baseline in §2 exactly (60 products / 60 active,
8 categories, 5 users, 4 orders, and all child tables; the only count delta is
one extra pending `password_reset_tokens` row created via the live site during
cutover — benign). Project ref `gfixrputopvsjhuctmov`, region
`ap-southeast-2`, session pooler
`aws-1-ap-southeast-2.pooler.supabase.com:5432` for migrations/restore and
transaction pooler `:6543` for the app. **Remaining step:** ensure the Vercel
project serving the production domain has `DATABASE_URL` set to *this*
project's transaction-pooler string (`…pooler.supabase.com:6543/postgres?schema=public&pgbouncer=true`) —
the deployed app otherwise reaches a different, empty database
(`/api/health` → `reason:"schema_not_applied"`).
Prisma stays the ORM; custom JWT auth stays unchanged.

## 1. Blocker: database credentials

The publishable key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) authenticates the
Data API/Auth APIs only — it is **not** a PostgreSQL credential and cannot be
used by Prisma. Verified locally: no DB password or Supabase access token is
present on the developer machine (CLI present but blocked by Windows
Application Control; project unlinked; no `SUPABASE_DB_PASSWORD`).

To unblock (dashboard: your project → **Connect** button):

- **Transaction pooler** (port `6543`, host `aws-0-<region>.pooler.supabase.com`,
  user `postgres.<project-ref>`, append `?pgbouncer=true`) → `DATABASE_URL`
- **Direct connection** (port `5432`, host `db.<project-ref>.supabase.co`,
  user `postgres`) — or the **session pooler** (port `5432` on the pooler host)
  if direct IPv6 is unavailable → `DIRECT_URL` (migrations only)
- Password forgotten? **Settings → Database → Reset database password.**

Enter values only into local `.env` files or the Vercel dashboard — never into
git, chat logs, or screenshots. Never expose any `service_role`/secret key to
the browser (`NEXT_PUBLIC_*` is public by definition).

## 2. Source baseline (verified 2026-12-10, local PostgreSQL :5433)

Source is reachable, migration history consistent (`20261209120000_init`
applied; drift-checked empty before baselining). Row counts to reproduce
exactly on the destination:

| Table | Rows | Table | Rows |
|---|---|---|---|
| roles | 3 | order_status_history | 8 |
| users | 5 | order_notes | 2 |
| password_reset_tokens | 1 | refund_requests | 2 |
| addresses | 2 | refund_history | 4 |
| categories | 8 | complaints | 2 |
| products | 60 (60 active) | complaint_history | 2 |
| product_images | 60 | support_tickets | 2 |
| product_reviews | 5 | support_messages | 4 |
| carts | 5 | team_messages | 4 |
| cart_items | 1 | chatbot_interactions | 4 |
| orders | 4 | notifications | 18 |
| order_items | 4 | audit_logs | 16 |
| payments | 4 | _prisma_migrations | 1 |
| shipments | 4 | | |

A verified custom-format backup exists outside the repo
(`pg_dump -Fc`, 89,627 bytes, 193 restore entries — regenerate before the real
cutover; never commit dumps).

## 3. Execution sequence (once credentials are available)

```bash
# 0. Fresh backup of the source (outside the repo)
pg_dump -h localhost -p 5433 -U shopverse -Fc -d shopverse -f shopverse-source.dump

# 1. Inspect the destination BEFORE touching it — must be empty or app-only schema:
#    SELECT table_name FROM information_schema.tables
#     WHERE table_schema='public' ORDER BY 1;
#    (Stop and reconcile if unrelated data exists. Do not overwrite.)

# 2. Apply the real migration SQL to the destination (DIRECT_URL = destination):
#    PowerShell:  $env:DIRECT_URL = "postgresql://postgres:<PASSWORD>@db.<ref>.supabase.co:5432/postgres?schema=public"
#    bash:        DIRECT_URL="postgresql://postgres:<PASSWORD>@db.<ref>.supabase.co:5432/postgres?schema=public"
npx prisma migrate deploy
npx prisma migrate status   # must say initialization applied, schema up to date

# 3. Transfer DATA ONLY (preserves UUIDs, timestamps, hashes, FK order):
pg_restore --host db.<ref>.supabase.co --port 5432 --username postgres \
  --dbname postgres --data-only --no-owner shopverse-source.dump
#    (PostgREST-facing roles/grants are not needed: Prisma connects as the
#     table owner via the connection string. Do NOT use --clean. The dump's
#     _prisma_migrations table data must be EXCLUDED so destination history
#     from step 2 stays authoritative:
#     pg_restore --data-only --table='!_prisma_migrations' ... )

# 4. Verify: recount every table (§2) against the destination, then FK integrity:
#    SELECT conname FROM pg_constraint WHERE convalidated = false;  -- expect 0 rows
#    SELECT count(*) FROM products WHERE is_active;                  -- expect 60

# 5. Point the app at Supabase (local .env for testing, Vercel env for prod):
#    DATABASE_URL = transaction-pooler :6543 ...?pgbouncer=true
#    DIRECT_URL   = direct/session        :5432
npm run build && npm run start   # then run the Phase 11 checks in PRODUCTION_CHECKLIST.md
```

## 4. Rules

- Never `migrate resolve` on a fresh destination — `migrate deploy` applies the
  real SQL there. (Baselining was only correct on the source, whose schema was
  created by `db push`; verified zero drift at the time.)
- Never `db push`, `migrate reset`, or `--clean` restores against production.
- Do **not** `npm run db:seed` the destination as a substitute for the transfer
  above — that would invent new UUIDs/orders instead of preserving the
  existing 5 users / 4 orders / histories. (Seed remains idempotent for
  catalogue-only recovery and skips demo users when `NODE_ENV=production`.)
- Keep both databases until counts/FK checks pass; cutover is an env-var
  change, rollback is in `ROLLBACK.md`.
