export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode = 400, code = 'BAD_REQUEST', details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export const Errors = {
  badRequest: (msg = 'Invalid request', details?: unknown) =>
    new AppError(msg, 400, 'BAD_REQUEST', details),
  unauthorized: (msg = 'Authentication required') =>
    new AppError(msg, 401, 'UNAUTHORIZED'),
  forbidden: (msg = 'You do not have permission to perform this action') =>
    new AppError(msg, 403, 'FORBIDDEN'),
  notFound: (msg = 'Resource not found') => new AppError(msg, 404, 'NOT_FOUND'),
  conflict: (msg = 'Conflict with existing resource', details?: unknown) =>
    new AppError(msg, 409, 'CONFLICT', details),
  tooMany: (msg = 'Too many requests') => new AppError(msg, 429, 'RATE_LIMITED'),
  internal: (msg = 'Something went wrong') => new AppError(msg, 500, 'INTERNAL_ERROR'),
};

/** Never leak raw Prisma/DB errors to clients. */
export function toSafeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  // Prisma unique constraint violation
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code);
    if (code === 'P2002') return Errors.conflict('A record with these details already exists');
    if (code === 'P2025') return Errors.notFound('The requested record was not found');
    if (code === 'P2003') return Errors.badRequest('Related record not found');
  }

  console.error('[Unhandled error]', error);
  return Errors.internal();
}
