# Shopverse Architecture

A single Next.js application (no microservices): App Router pages call REST API routes; API routes are thin adapters over a service layer; services own all business rules and transactions; Prisma is the only DB access path.

```
Browser (React pages/components)
   │  fetch + JWT (Bearer/localStorage) or httpOnly cookie
   ▼
src/middleware.ts        Edge gate: public API allowlist, 401/403 JSON for APIs,
   │                     redirects for /admin, /account, /checkout pages
   ▼
src/app/api/**/route.ts  Thin handlers: auth → Zod parse → service → envelope response
   │
   ▼
src/services/*.ts        Business logic + Prisma transactions (cart, order, refund,
   │                     complaint, support, team, audit/notification)
   ▼
src/lib/db.ts (Prisma) ──► PostgreSQL
```

## Layers

- **`src/app/api/**`** — one folder per resource module (auth, products, cart, checkout, orders, refunds, complaints, support, team, chatbot, payments, shipments, notifications, admin/*). Handlers never contain business logic beyond parsing; shared helpers live in `src/lib/api/` (`handler` wraps errors, `response` builds the `{success,message,data,meta}` envelope, `errors` maps Prisma codes to safe messages, `rate-limit` is an in-process fixed-window limiter).
- **`src/services/`** — the only place transactions and multi-write invariants live. E.g. `order.service.createOrder` re-reads the cart from the DB, recomputes totals with `src/lib/pricing.ts`, conditionally decrements stock, writes order/payment/shipment/history, clears the cart, notifies and audits — atomically.
- **`src/lib/auth/`** — bcrypt hashing (`password.ts`), HS256 JWT via `jose` (`jwt.ts`, edge-compatible for middleware), and `session.ts` which **re-reads the user from the DB on every request** so role changes/deactivation apply immediately. `requireAuth/requireRole/requireAdmin/requireStaff` + ownership guards.
- **`src/lib/validations/`** — single Zod schema module; every mutating endpoint parses with it (422 on failure).
- **Frontend** — all pages are client components fetching the public API (no direct DB access, no hardcoded products). `components/providers.tsx` holds auth + cart stores; `components/layout.tsx` renders header (search suggestions, category nav, live cart badge, account menu) and footer; `components/chatbot.tsx` is the rule-based assistant widget. Client-safe formatting lives in `src/lib/format.ts` (server-only helpers stay in `src/lib/utils.ts`).

## Security posture

- Passwords: bcrypt(12); reset tokens stored SHA-256-hashed, single-use, 1h expiry; reset responses don't reveal whether an account exists.
- Sessions: JWT in httpOnly `Secure` (prod) `SameSite=Lax` cookie **and** Bearer support for API clients/tests.
- Authorization: middleware allowlist + per-route role checks + per-resource ownership checks (defence in depth; middleware alone is never trusted).
- Input: Zod on every body/query; Prisma parameterization everywhere (no raw SQL except `SELECT 1` health check); price fields are never accepted from clients.
- Headers: `X-Content-Type-Options`, `X-Frame-Options: DENY`, referrer & permissions policies via `next.config.mjs`.
- Rate limits: login/register/password-reset/chatbot per-IP buckets.
- Audit: admin mutations write `audit_logs`; sensitive errors are logged server-side but returned as generic messages.
- Secrets: only via env (`DATABASE_URL`, `JWT_SECRET`); `.env.example` documents every variable; `.env` is gitignored.

## Known trade-offs (deliberate, documented)

- **In-process rate limiter & chatbot session storage** — fine for single-instance/demo; swap for Redis in multi-instance deployments.
- **Support messaging via polling** (6s) instead of WebSockets — simpler, stateless, adequate at this scale.
- **Mock payment + simulated shipments** — clearly labelled in schema (`isMock`, `isSimulated`), API responses and UI copy. Integrating a real gateway/courier means replacing `createOrder`'s payment block and the `shipments` writes behind the same interfaces.
- **Password-reset token returned in API response** when no mailer is configured (demo mode), clearly messaged in the UI.
- **Team-message read markers** stored as a Postgres `string[]` — simple and sufficient for small internal teams.
