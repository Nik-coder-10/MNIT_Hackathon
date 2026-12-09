import type { NextRequest } from 'next/server';
import type { RoleName, User } from '@prisma/client';
import { prisma } from '@/lib/db';
import { Errors } from '@/lib/api/errors';
import { TOKEN_COOKIE, verifyToken, type TokenPayload } from './jwt';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: RoleName;
  isActive: boolean;
}

export function readToken(req: NextRequest): string | null {
  const header = req.headers.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7).trim();
  return req.cookies.get(TOKEN_COOKIE)?.value ?? null;
}

export async function verifyRequest(req: NextRequest): Promise<TokenPayload | null> {
  const token = readToken(req);
  if (!token) return null;
  return verifyToken(token);
}

/**
 * Resolves the current user from the token and re-reads their record from the
 * database so role changes / deactivation take effect immediately.
 */
export async function getCurrentUser(req: NextRequest): Promise<AuthUser | null> {
  const payload = await verifyRequest(req);
  if (!payload) return null;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { role: true },
  });
  if (!user || !user.isActive) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    isActive: user.isActive,
  };
}

export async function requireAuth(req: NextRequest): Promise<AuthUser> {
  const user = await getCurrentUser(req);
  if (!user) throw Errors.unauthorized('Please sign in to continue');
  return user;
}

export async function requireRole(req: NextRequest, ...roles: RoleName[]): Promise<AuthUser> {
  const user = await requireAuth(req);
  if (!roles.includes(user.role)) throw Errors.forbidden();
  return user;
}

export async function requireAdmin(req: NextRequest): Promise<AuthUser> {
  return requireRole(req, 'ADMIN');
}

export async function requireStaff(req: NextRequest): Promise<AuthUser> {
  return requireRole(req, 'ADMIN', 'SUPPORT_AGENT');
}

/** Ownership guard — customers may only touch their own resources. */
export function assertOwner(user: AuthUser, ownerId: string, allowStaff = true): void {
  if (user.id === ownerId) return;
  if (allowStaff && (user.role === 'ADMIN' || user.role === 'SUPPORT_AGENT')) return;
  throw Errors.forbidden('You can only access your own resources');
}

export type { User };
