import type { NextRequest, NextResponse } from 'next/server';
import { ZodSchema } from 'zod';
import { AppError, Errors } from './errors';
import { failure } from './response';

export type RouteContext = { params: Promise<Record<string, string>> };
export type RouteHandler = (
  req: NextRequest,
  ctx: RouteContext,
) => Promise<NextResponse> | NextResponse;

/** Wrap a route with consistent error handling — no stack traces escape. */
export function apiHandler(handler: RouteHandler): RouteHandler {
  return async (req, ctx) => {
    try {
      return await handler(req, ctx);
    } catch (error) {
      return failure(error);
    }
  };
}

export async function getParams(ctx: RouteContext): Promise<Record<string, string>> {
  return ctx.params;
}

export async function parseBody<T>(req: NextRequest, schema: ZodSchema<T>): Promise<T> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    throw Errors.badRequest('Request body must be valid JSON');
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new AppError('Validation failed', 422, 'VALIDATION_ERROR', result.error.flatten());
  }
  return result.data;
}

export function parseQuery<T>(req: NextRequest, schema: ZodSchema<T>): T {
  const obj = Object.fromEntries(new URL(req.url).searchParams.entries());
  const result = schema.safeParse(obj);
  if (!result.success) {
    throw new AppError('Invalid query parameters', 422, 'VALIDATION_ERROR', result.error.flatten());
  }
  return result.data;
}
