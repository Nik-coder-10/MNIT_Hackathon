# Contributing to Shopverse

Thanks for helping improve Shopverse! This is a learning-friendly, MIT-licensed project.

## Getting started

1. Fork the repo and clone your fork.
2. Follow [docs/SETUP.md](docs/SETUP.md) (Docker PostgreSQL + `.env` + seed).
3. Run `npm run dev` and confirm the store loads seeded products.

## Workflow

- **Branches:** `feat/<short-name>`, `fix/<short-name>`, `docs/<short-name>`, `test/<short-name>` (e.g. `feat/order-tracking`, `fix/cart-stock-check`).
- Keep PRs focused on one concern; open an issue first for anything larger than a small fix.
- **Commits:** imperative mood, e.g. `Add refund duplicate guard`, `Fix stock restore on cancel`.

## Code conventions

- TypeScript strict mode; no `any` without justification.
- **API routes stay thin:** authenticate → validate with Zod (`src/lib/validations`) → call a service in `src/services/` → return the standard envelope (`src/lib/api/response.ts`). Put business rules and transactions in services, never in route handlers or React components.
- Money is `Decimal` end-to-end; totals are always recomputed server-side — never trust client-sent prices.
- Multi-write operations (checkout, cancellation, refunds) must run in a Prisma transaction.
- Customer resources must pass ownership checks; staff-only data (team messages, order notes) must never be reachable by `CUSTOMER` tokens.
- UI: Tailwind utilities + shared components in `src/components/ui.tsx`; Lucide icons only; keep the clean Amazon/Flipkart-inspired look — no gradients-overload or copied branding.
- Format with Prettier (`npm run format`) before committing.

## Before opening a PR

```bash
npm run typecheck
npm run lint
npm run test:unit
npm run test:integration   # needs a test PostgreSQL (see docs/SETUP.md)
npm run build
```

Manually verify the affected flow in the browser (and affected APIs via the docs examples). Describe in the PR: what changed, why, how you tested it, and screenshots for UI changes.

## Reporting bugs / requesting features

Use the issue templates. Include steps to reproduce, expected vs actual behaviour, your role (customer/admin/support), and relevant API responses (without tokens or secrets).
