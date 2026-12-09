import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';

/**
 * Liveness/readiness probe for Vercel, Docker and uptime monitors.
 *
 * Distinguishes, without leaking any values:
 * - database_not_configured: DATABASE_URL is not set in this environment
 * - database_unreachable:    nothing answers at the configured database
 * - schema_not_applied:      database answers, but app tables are missing
 *                            (run `prisma migrate deploy` — see
 *                            docs/SUPABASE_MIGRATION.md)
 * Returns 200 only when the database answers AND the app schema exists.
 * Never includes connection strings, error details or internals.
 */
function degraded(reason: string, db: boolean, schema: boolean) {
  return NextResponse.json(
    {
      success: false,
      message: 'Service degraded',
      data: {
        status: 'degraded',
        db,
        schema,
        reason,
        timestamp: new Date().toISOString(),
      },
      error: { code: 'SERVICE_UNAVAILABLE' },
    },
    { status: 503 },
  );
}

export const GET = apiHandler(async (_req: NextRequest) => {
  if (!process.env.DATABASE_URL) {
    return degraded('database_not_configured', false, false);
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch {
    return degraded('database_unreachable', false, false);
  }

  try {
    await prisma.$queryRaw`SELECT 1 FROM "products" LIMIT 1`;
    await prisma.$queryRaw`SELECT 1 FROM "categories" LIMIT 1`;
  } catch {
    return degraded('schema_not_applied', true, false);
  }

  return success(
    { status: 'ok', db: true, schema: true, timestamp: new Date().toISOString() },
    'Health check',
  );
});
