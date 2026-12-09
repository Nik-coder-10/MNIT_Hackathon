import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { isSupabaseConfigured } from './env';

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Server Supabase client for Server Components / Server Actions / Route Handlers.
 * Pass the cookie store from `await cookies()` (Next 15), or omit it to read
 * cookies internally.
 */
export const createClient = (cookieStore?: CookieStore) => {
  const store = cookieStore;
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.',
    );
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      async getAll() {
        const s = store ?? (await cookies());
        return s.getAll();
      },
      async setAll(cookiesToSet) {
        try {
          const s = store ?? (await cookies());
          cookiesToSet.forEach(({ name, value, options }) => s.set(name, value, options));
        } catch {
          // Called from a Server Component — ignored because middleware
          // refreshes sessions. See src/utils/supabase/middleware.ts.
        }
      },
    },
  });
};
