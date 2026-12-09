# Vercel Deployment Guide

**Status: DEPLOYED at https://shoppverse.vercel.app** (GitHub→Vercel
auto-deploy verified: pushes deploy live in ~1 minute). Supabase PostgreSQL
migration is complete (see `SUPABASE_MIGRATION.md`). One known issue at
last check: the deployed app reaches *a* database (`/api/health` → `db:true`)
but reports `schema_not_applied` — its `DATABASE_URL` does not point at the
migrated Supabase project (ref `gfixrputopvsjhuctmov`). Correcting that env
var to the transaction-pooler string for this project + redeploying resolves
it; no code change needed. This document remains the operating procedure.

## Configuration in repo

- `vercel.json` — framework `nextjs`, install `npm install`, build
  `npm run build` (= `prisma generate && next build`), dev `npm run dev`,
  function region pinned to `syd1` (Sydney), matching the Supabase project
  region `ap-southeast-2` — co-locating functions with the database
  materially reduces API latency. Change it in `vercel.json` if the
  Supabase project ever moves regions.
- Prisma: `binaryTargets = ["native", "rhel-openssl-3.0.x"]` so the generated
  client includes the serverless (AWS Lambda/RHEL) engine. The client is a
  globalThis singleton (`src/lib/db.ts`) — one client per warm instance,
  talking to the pooled `DATABASE_URL`.
- Middleware is Edge-compatible (`jose` verification + `@supabase/ssr`
  session refresh, failure-safe). API routes run on the default Node.js
  runtime (Prisma-compatible); no route declares the Edge runtime.
- No filesystem writes, no local-only files at runtime; product images are
  external URLs with an onError placeholder fallback.

## Deploy sequence

1. **Database first** (controlled release step — migrations are *not* run by
   Vercel builds): complete `SUPABASE_MIGRATION.md` steps 1–4, verify counts.
2. **Import the repo**: Vercel Dashboard → Add New → Project → import
   `Nik-coder-10/MNIT_Hackathon`, branch `main`, framework preset Next.js
   (settings come from `vercel.json`).
3. **Environment variables** (Production scope; Preview gets its own values —
   never production DB credentials in Preview): see `PRODUCTION_CHECKLIST.md`
   §Environment. `NODE_ENV=production` is set by Vercel automatically.
4. **Deploy**, then run the post-deploy checks in `PRODUCTION_CHECKLIST.md`
   against the real `*.vercel.app` URL (`/api/health` must return
   `{status:"ok", db:true}` with HTTP 200).
5. Optional CLI equivalent (run it yourself after `vercel login`):
   `vercel link` → `vercel env add DATABASE_URL production` (paste pooled URL)
   → … → `vercel --prod`.

## Notes / limitations

- **Rate limiter is in-memory per instance** (`src/lib/api/rate-limit.ts`):
  on serverless this is approximate (resets on cold start, per-instance
  buckets). Accepted for this deployment; move to a shared store (e.g.
  Upstash Redis) before relying on it for strict abuse control.
- **Support-chat polling** is client-side `setInterval` against regular API
  routes — fully serverless-compatible; no WebSockets/cron needed.
- **Password-reset emails are not sent** (no mailer integrated): in production
  the API intentionally never returns the token. Integrate an email provider
  and send the token from `POST /api/auth/password/request` before offering
  self-service resets to real users.
- Preview deployments: point them at a *separate* preview database (or the
  same read-only-ish dev database) — never production `DATABASE_URL`.
