import { NextResponse } from 'next/server';
import type { ZodError } from 'zod';
import { AppError, toSafeError } from './errors';

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  [key: string]: unknown;
}

export function success<T>(
  data: T,
  message = 'OK',
  status = 200,
  meta?: ApiMeta,
): NextResponse {
  const body: Record<string, unknown> = { success: true, message, data };
  if (meta) body.meta = meta;
  return NextResponse.json(body, { status });
}

export function created<T>(data: T, message = 'Created successfully') {
  return success(data, message, 201);
}

export function failure(error: unknown): NextResponse {
  const appError = error instanceof AppError ? error : toSafeError(error);
  const body: Record<string, unknown> = {
    success: false,
    message: appError.message,
    error: { code: appError.code },
  };
  if (appError.details) body.error = { ...(body.error as object), details: appError.details };
  return NextResponse.json(body, { status: appError.statusCode });
}

export function validationError(error: ZodError): NextResponse {
  return NextResponse.json(
    {
      success: false,
      message: 'Validation failed',
      error: {
        code: 'VALIDATION_ERROR',
        details: error.flatten(),
      },
    },
    { status: 422 },
  );
}
