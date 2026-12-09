import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl && supabaseKey);
}

/** Browser Supabase client (uses the publishable/anon key — safe for the browser). */
export const createClient = () =>
  createBrowserClient(supabaseUrl!, supabaseKey!);
