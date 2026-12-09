import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

// Cache on globalThis unconditionally: in serverless runtimes (Vercel) the
// module may be evaluated more than once per warm instance, and reusing one
// client avoids exhausting pooled database connections. Production database
// access must still go through a pooler (see docs/DEPLOYMENT.md).
globalForPrisma.prisma = prisma;

export default prisma;
