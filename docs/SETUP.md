# Shopverse Setup Guide

## Prerequisites

- Node.js ≥ 20 and npm
- Docker (recommended for PostgreSQL) **or** any local PostgreSQL 16
- Git

## 1. Clone & install

```bash
git clone https://github.com/Nik-coder-10/MNIT_Hackathon.git
cd MNIT_Hackathon
npm install
```

## 2. Environment

```bash
cp .env.example .env
```

Edit `.env`:

| Variable | Required | Notes |
|---|---|---|
| `DATABASE_URL` | ✔ | e.g. `postgresql://shopverse:shopverse@localhost:5432/shopverse?schema=public` |
| `JWT_SECRET` | ✔ | ≥32 random chars: `openssl rand -base64 32` (PowerShell: `[Convert]::ToBase64String((1..32 \| % {Get-Random -Maximum 256}))`) |
| `JWT_EXPIRES_IN` | optional | Default `7d` |
| `TEST_DATABASE_URL` | for integration tests | Separate database, e.g. on port 5433 (`docker compose up -d test-db`) |
| `NEXT_PUBLIC_APP_URL` | optional | Used in docs/links |
| `SENTRY_DSN` | optional | Error-monitoring hook; leave empty to disable |

Never commit `.env`.

### Optional: Supabase integration

Shopverse's store data and auth remain on Prisma/PostgreSQL + its own JWT.
Supabase is wired in **additively** for projects that want it (e.g. a future
feature backed by Supabase tables/storage):

```bash
npm install @supabase/supabase-js @supabase/ssr
```

Put values in `.env.local` (gitignored — see `.env.example`):
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
(the publishable key is browser-safe; **never** expose a `service_role`/secret
key in `NEXT_PUBLIC_*`). Helpers live in `src/utils/supabase/`
(`client.ts` browser, `server.ts` server components, `middleware.ts` session
refresh, wired into `src/middleware.ts`). Visit `/supabase` to see the
connection status. The Supabase agent skill is installed under
`.agents/skills/supabase/` for AI coding tools.

## 3. PostgreSQL

**Option A — Docker (recommended):**

```bash
docker compose up -d db        # shopverse DB on :5432
docker compose up -d test-db   # shopverse_test DB on :5433 (for tests)
```

**Option B — local PostgreSQL:** create role/db matching your `DATABASE_URL`, e.g.

```sql
CREATE USER shopverse WITH PASSWORD 'shopverse' CREATEDB;
CREATE DATABASE shopverse OWNER shopverse;
CREATE DATABASE shopverse_test OWNER shopverse;
```

## 4. Database schema & seed

```bash
npx prisma migrate deploy   # applies prisma/migrations/*/migration.sql
# …or, for rapid local iteration without migration files:
npm run db:push

npm run db:seed             # idempotent: roles, 8 categories, 60 products, demo users
```

Seeded demo logins (local development only):

| Role | Email | Password |
|---|---|---|
| Admin | `admin@shopverse.local` | `Admin@123` |
| Support agent | `support@shopverse.local` | `Support@123` |
| Customer | `customer@shopverse.local` | `Customer@123` |

## 5. Run

```bash
npm run dev        # http://localhost:3000
# production:
npm run build && npm run start
```

Verify: open `http://localhost:3000/api/health` → `{success:true,data:{status:"ok",db:true}}`.

## 6. Tests

```bash
npm run typecheck        # tsc --noEmit
npm run lint             # ESLint (next/core-web-vitals)
npm run test:unit        # pricing + chatbot intents, no DB needed

# Integration (real PostgreSQL):
docker compose up -d test-db
# PowerShell:
$env:TEST_DATABASE_URL="postgresql://shopverse:shopverse@localhost:5433/shopverse_test?schema=public"
$env:DATABASE_URL=$env:TEST_DATABASE_URL
npx prisma db push
npm run test:integration
# bash:
TEST_DATABASE_URL=postgresql://shopverse:shopverse@localhost:5433/shopverse_test \
DATABASE_URL=postgresql://shopverse:shopverse@localhost:5433/shopverse_test \
  npx prisma db push && npm run test:integration
```

> Note: on Windows machines with Application Control policies, Vitest's Rollup native binaries may be blocked locally; the suite runs normally on Linux/macOS and in CI.

## Production

1. Provision managed PostgreSQL (Supabase, Neon, RDS, …) and set `DATABASE_URL` (with `?sslmode=require` if your provider needs it).
2. Set a strong `JWT_SECRET`, `NODE_ENV=production`.
3. `npx prisma migrate deploy`
4. `npm run build` (or `docker build -t shopverse .` and run with env vars; the image health-checks `/api/health`)
5. `npm run start` behind your platform's HTTPS terminator (cookies become `Secure` automatically in production).
6. Optionally seed demo data with `npm run db:seed` — **remove demo users before real use** or rotate their passwords.

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for every endpoint and [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) for the data model.
