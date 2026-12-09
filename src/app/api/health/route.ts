import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { apiHandler } from '@/lib/api/handler';
import { success } from '@/lib/api/response';

/**
 * Liveness/readiness probe for Vercel, Docker and uptime monitors.
 * Returns 200 only when the database answers; 503 (degraded) otherwise.
 * Never includes connection strings, error details or internals.
 */
export const GET = apiHandler(async (_req: NextRequest) => {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }

  if (!db) {
    return NextResponse.json(
      {
        success: false,
        message: 'Database unavailable',
        data: { status: 'degraded', db: false, timestamp: new Date().toISOString() },
        error: { code: 'SERVICE_UNAVAILABLE' },
      },
      { status: 503 },
    );
  }

  return success(
    { status: 'ok', db: true, timestamp: new Date().toISOString() },
    'Health check',
  );
});
