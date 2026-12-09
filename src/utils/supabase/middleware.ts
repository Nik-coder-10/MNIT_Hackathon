import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';
import { getSupabaseEnv, isSupabaseConfigured } from './env';

/**
 * Refreshes the Supabase session (rotates cookies when needed) and returns
 * the response whose cookies must be forwarded to the client.
 *
 * IMPORTANT: `supabase.auth.getUser()` must be called here so the SDK sees
 * the request cookies and refreshes expiring tokens. When Supabase env vars
 * are absent this is a no-op pass-through, so Shopverse's own JWT auth
 * (src/middleware.ts) keeps working unchanged.
 */
export async function updateSession(request: NextRequest): Promise<NextResponse> {
  let supabaseResponse = NextResponse.next({ request });

  if (!isSupabaseConfigured()) return supabaseResponse;

  const { url, publishableKey } = getSupabaseEnv();

  const supabase = createServerClient(url!, publishableKey!, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  try {
    // Refreshes the session cookie if it is about to expire.
    await supabase.auth.getUser();
  } catch {
    // Network/policy failures must never break Shopverse's own auth flows.
  }

  return supabaseResponse;
}

/** Back-compat alias matching the generated Supabase starter snippet. */
export const createClient = updateSession;
